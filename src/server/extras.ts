import { and, asc, eq, inArray, max } from "drizzle-orm";
import type { DB } from "@/db/client";
import { extras, media } from "@/db/schema";
import { mediaUrl } from "@/lib/media-url";
import type { ExtraKind } from "@/lib/validation/extras";
import { logActivity } from "@/server/activity";

export type ExtraRow = { id: string; kind: ExtraKind; payload: Record<string, unknown>; order: number };

export async function listExtras(db: DB, kind: ExtraKind): Promise<ExtraRow[]> {
  const rows = await db.select().from(extras).where(eq(extras.kind, kind)).orderBy(asc(extras.order), asc(extras.createdAt));
  return rows.map((r) => ({ id: r.id, kind: r.kind, payload: r.payload, order: r.order }));
}

/**
 * Saves a validated payload. With `id` it updates that row; a snippet always
 * replaces the existing one (there is only one star-code snippet).
 */
export async function saveExtra(db: DB, kind: ExtraKind, payload: Record<string, unknown>, id?: string): Promise<{ id: string }> {
  if (kind === "snippet" && !id) {
    const [existing] = await db.select({ id: extras.id }).from(extras).where(eq(extras.kind, "snippet")).limit(1);
    id = existing?.id;
  }
  if (id) {
    const [row] = await db
      .update(extras)
      .set({ payload })
      .where(and(eq(extras.id, id), eq(extras.kind, kind)))
      .returning({ id: extras.id });
    if (!row) throw new Error(`Extra ${id} not found`);
    await logActivity(db, { action: "update", entity: "extra", entityId: id });
    return row;
  }
  const [{ last }] = await db.select({ last: max(extras.order) }).from(extras).where(eq(extras.kind, kind));
  const [row] = await db
    .insert(extras)
    .values({ kind, payload, order: (last ?? -1) + 1 })
    .returning({ id: extras.id });
  await logActivity(db, { action: "create", entity: "extra", entityId: row.id });
  return row;
}

export async function deleteExtra(db: DB, id: string): Promise<void> {
  await db.delete(extras).where(eq(extras.id, id));
  await logActivity(db, { action: "delete", entity: "extra", entityId: id });
}

/** Reorders within one kind only. */
export async function reorderExtras(db: DB, kind: ExtraKind, ids: string[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(extras)
        .set({ order: index })
        .where(and(eq(extras.id, id), eq(extras.kind, kind)));
    }
  });
}

export type PhotoItem = { id: string; url: string; alt: string; width: number | null; height: number | null; caption: string; place: string };

/** Photos Ahmed took, in his order, with their image URLs (entries whose image was deleted are skipped). */
export async function listPhotos(db: DB): Promise<PhotoItem[]> {
  const rows = await listExtras(db, "photo");
  const ids = rows.map((r) => String(r.payload.mediaId ?? "")).filter(Boolean);
  if (ids.length === 0) return [];
  const found = await db.select().from(media).where(inArray(media.id, ids));
  const byId = new Map(found.map((m) => [m.id, m]));
  return rows.flatMap((r) => {
    const m = byId.get(String(r.payload.mediaId));
    if (!m) return [];
    return [
      {
        id: r.id,
        url: mediaUrl(m.url, { width: 1200 }),
        alt: m.alt,
        width: m.width,
        height: m.height,
        caption: String(r.payload.caption ?? ""),
        place: String(r.payload.place ?? ""),
      },
    ];
  });
}

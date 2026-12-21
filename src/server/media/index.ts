import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { DB } from "@/db/client";
import {
  chapters,
  experienceItems,
  extras,
  media,
  posts,
  profile,
  projectMedia,
  projects,
  settings,
} from "@/db/schema";
import { toFieldIssues, type ActionResult, type FieldIssue } from "@/lib/action-result";
import { mediaMetaSchema, type MediaMetaInput } from "@/lib/validation/media";
import { logActivity } from "@/server/activity";
import { createCloudinaryStorage } from "./cloudinary";
import { createFakeStorage } from "./fake";
import { checkAsset, kindOfFormat, type MediaKind, type MediaStorage } from "./storage";

export * from "./storage";

export type MediaItem = {
  id: string;
  url: string;
  publicId: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  tags: string[];
  folder: string | null;
  createdAt: Date;
  usage: number;
};

type StorageConfig = Partial<
  Record<"CLOUDINARY_CLOUD_NAME" | "CLOUDINARY_API_KEY" | "CLOUDINARY_API_SECRET" | "MEDIA_STORAGE" | "NODE_ENV", string>
>;

const notConfigured: MediaStorage = {
  configured: false,
  signUpload: () => {
    throw new Error("Cloudinary isn't set up yet");
  },
  fetchAsset: async () => null,
  destroy: async () => {},
};

export function createMediaStorage(config: StorageConfig): MediaStorage {
  if (config.MEDIA_STORAGE === "fake") {
    if (config.NODE_ENV === "production") throw new Error("The fake media storage is not allowed in production");
    return createFakeStorage();
  }
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = config;
  if (!cloudName || !apiKey || !apiSecret) return notConfigured;
  return createCloudinaryStorage({ cloudName, apiKey, apiSecret });
}

/** The storage for this process, from environment variables. */
export function getMediaStorage(): MediaStorage {
  return createMediaStorage(process.env);
}

type MediaRow = typeof media.$inferSelect;

function toItem(row: MediaRow, usage: number): MediaItem {
  return {
    id: row.id,
    url: row.url,
    publicId: row.cloudinaryPublicId,
    format: row.format,
    bytes: row.bytes,
    width: row.width,
    height: row.height,
    alt: row.alt,
    tags: row.tags,
    folder: row.folder,
    createdAt: row.createdAt,
    usage,
  };
}

const bodyUses = (column: AnyPgColumn, id: string) =>
  sql`jsonb_path_exists(${column}, '$.** ? (@.mediaId == $id)', jsonb_build_object('id', ${id}::text))`;

/** Every place a media item is referenced (spec §11: delete is blocked while in use). */
export async function mediaUsage(db: DB, id: string): Promise<{ count: number; places: string[] }> {
  const places: string[] = [];
  const add = (rows: { title: string }[], what: string) => rows.forEach((r) => places.push(`${what}: ${r.title}`));

  add(
    await db.select({ title: projects.title }).from(projects).where(or(eq(projects.coverId, id), eq(projects.architectureImageId, id))),
    "Project",
  );
  add(
    await db
      .select({ title: projects.title })
      .from(projectMedia)
      .innerJoin(projects, eq(projects.id, projectMedia.projectId))
      .where(eq(projectMedia.mediaId, id)),
    "Project gallery",
  );
  add(await db.select({ title: posts.title }).from(posts).where(or(eq(posts.coverId, id), bodyUses(posts.body, id))), "Journal post");
  add(
    await db.select({ title: chapters.title }).from(chapters).where(or(eq(chapters.illustrationId, id), bodyUses(chapters.body, id))),
    "Journey chapter",
  );
  add(await db.select({ title: experienceItems.title }).from(experienceItems).where(eq(experienceItems.mediaId, id)), "Experience");
  add(
    await db
      .select({ title: sql<string>`'Secret journal item'` })
      .from(extras)
      .where(sql`${extras.payload}->>'mediaId' = ${id}`),
    "Extras",
  );
  if ((await db.select({ id: profile.id }).from(profile).where(eq(profile.cvMediaId, id))).length > 0) places.push("Profile: CV");
  const settingsRefs = await db
    .select({
      social: sql<boolean>`${settings.data}#>>'{seo,socialImageId}' = ${id}`,
      map: sql<boolean>`${settings.data}#>>'{journey,mapImageId}' = ${id}`,
    })
    .from(settings);
  for (const s of settingsRefs) {
    if (s.social) places.push("Settings: social preview image");
    if (s.map) places.push("Settings: journey map");
  }
  return { count: places.length, places };
}

export async function listMedia(
  db: DB,
  { query, tag, folder, kind }: { query?: string; tag?: string; folder?: string; kind?: MediaKind } = {},
): Promise<MediaItem[]> {
  const filters: SQL[] = [];
  if (query?.trim()) filters.push(ilike(media.alt, `%${query.trim()}%`));
  if (tag) filters.push(sql`${tag} = any(${media.tags})`);
  if (folder) filters.push(eq(media.folder, folder));
  if (kind) filters.push(kind === "cv" ? eq(media.format, "pdf") : sql`${media.format} <> 'pdf'`);
  const rows = await db
    .select()
    .from(media)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(media.createdAt));
  return Promise.all(rows.map(async (row) => toItem(row, (await mediaUsage(db, row.id)).count)));
}

export async function getMediaItem(db: DB, id: string): Promise<MediaItem | null> {
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  return row ? toItem(row, (await mediaUsage(db, id)).count) : null;
}

/**
 * Saves a media row for an asset the browser just uploaded, after checking what the
 * storage actually holds. A rejected asset is destroyed (spec §13).
 */
export async function saveUploadedMedia(
  db: DB,
  storage: MediaStorage,
  input: { publicId: string; kind: MediaKind } & MediaMetaInput,
): Promise<ActionResult<MediaItem>> {
  const meta = mediaMetaSchema.safeParse(input);
  if (!meta.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(meta.error.issues) };
  const asset = await storage.fetchAsset(input.publicId, input.kind);
  if (!asset) return { ok: false, error: "NOT_FOUND", message: "The upload could not be found" };
  const check = checkAsset(input.kind, asset);
  if (!check.ok) {
    await storage.destroy(asset.publicId, input.kind);
    return { ok: false, error: "VALIDATION", message: check.reason };
  }
  const [row] = await db
    .insert(media)
    .values({
      cloudinaryPublicId: asset.publicId,
      url: asset.url,
      width: asset.width,
      height: asset.height,
      format: asset.format.toLowerCase(),
      bytes: asset.bytes,
      ...meta.data,
    })
    .returning();
  await logActivity(db, { action: "create", entity: "media", entityId: row.id });
  return { ok: true, data: toItem(row, 0) };
}

export async function updateMediaMeta(db: DB, id: string, input: MediaMetaInput): Promise<ActionResult<MediaItem>> {
  const meta = mediaMetaSchema.safeParse(input);
  if (!meta.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(meta.error.issues) };
  const [row] = await db.update(media).set(meta.data).where(eq(media.id, id)).returning();
  if (!row) return { ok: false, error: "NOT_FOUND" };
  await logActivity(db, { action: "update", entity: "media", entityId: id });
  return { ok: true, data: toItem(row, (await mediaUsage(db, id)).count) };
}

export async function deleteMedia(db: DB, storage: MediaStorage, id: string): Promise<ActionResult<void>> {
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!row) return { ok: false, error: "NOT_FOUND" };
  const { count } = await mediaUsage(db, id);
  if (count > 0) return { ok: false, error: "IN_USE", message: `Used in ${count} place${count === 1 ? "" : "s"}` };
  await db.delete(media).where(eq(media.id, id));
  await storage.destroy(row.cloudinaryPublicId, kindOfFormat(row.format));
  await logActivity(db, { action: "delete", entity: "media", entityId: id });
  return { ok: true, data: undefined };
}

/** Swaps the file behind a media row: same id, so every reference keeps working. */
export async function replaceMedia(
  db: DB,
  storage: MediaStorage,
  id: string,
  newPublicId: string,
): Promise<ActionResult<MediaItem>> {
  const [old] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!old) return { ok: false, error: "NOT_FOUND" };
  const kind = kindOfFormat(old.format);
  const asset = await storage.fetchAsset(newPublicId, kind);
  if (!asset) return { ok: false, error: "NOT_FOUND", message: "The upload could not be found" };
  const check = checkAsset(kind, asset);
  if (!check.ok) {
    await storage.destroy(asset.publicId, kind);
    return { ok: false, error: "VALIDATION", message: check.reason };
  }
  const [row] = await db
    .update(media)
    .set({
      cloudinaryPublicId: asset.publicId,
      url: asset.url,
      width: asset.width,
      height: asset.height,
      format: asset.format.toLowerCase(),
      bytes: asset.bytes,
    })
    .where(eq(media.id, id))
    .returning();
  await storage.destroy(old.cloudinaryPublicId, kind);
  await logActivity(db, { action: "update", entity: "media", entityId: id });
  return { ok: true, data: toItem(row, (await mediaUsage(db, id)).count) };
}

/**
 * Checks that every referenced media id exists and is the right kind, so a stale or
 * forged id becomes a field issue instead of a foreign-key error.
 */
export async function checkMediaRefs(
  db: DB,
  refs: { path: string; id: string | null | undefined; kind: MediaKind }[],
): Promise<FieldIssue[]> {
  const wanted = refs.filter((r): r is { path: string; id: string; kind: MediaKind } => !!r.id);
  if (wanted.length === 0) return [];
  const rows = await db
    .select({ id: media.id, format: media.format })
    .from(media)
    .where(inArray(media.id, [...new Set(wanted.map((r) => r.id))]));
  const formats = new Map(rows.map((r) => [r.id, r.format]));
  const issues: FieldIssue[] = [];
  for (const ref of wanted) {
    const format = formats.get(ref.id);
    if (!format) issues.push({ path: ref.path, message: "That file is no longer in the media library" });
    else if (kindOfFormat(format) !== ref.kind) {
      issues.push({ path: ref.path, message: ref.kind === "cv" ? "CV must be a PDF" : "Choose an image" });
    }
  }
  return issues;
}

import { and, asc, eq, isNotNull, lte, max, sql, type SQL } from "drizzle-orm";
import type { DB } from "@/db/client";
import { chapters, media, settings } from "@/db/schema";
import { mediaUrl } from "@/lib/media-url";
import { sanitizeDoc, type RichTextDoc } from "@/lib/rich-text/sanitize";
import { slugify } from "@/lib/slug";
import type { ChapterInput } from "@/lib/validation/chapter";
import { logActivity } from "@/server/activity";
import { reorder } from "@/server/ordering";
import { uniqueSlugIn } from "@/server/slugs";

export type ChapterListItem = {
  id: string;
  slug: string;
  order: number;
  yearLabel: string;
  title: string;
  summary: string;
  illustrationUrl: string | null;
  lantern: { x: number; y: number } | null;
  publishState: "draft" | "published";
};

export type ChapterDetail = ChapterListItem & { body: RichTextDoc; illustrationAlt: string | null };
export type ChapterForEdit = ChapterInput & { id: string; slug: string; publishState: "draft" | "published" };

type Row = typeof chapters.$inferSelect;

function toListItem(row: Row, illustrationUrl: string | null): ChapterListItem {
  return {
    id: row.id,
    slug: row.slug,
    order: row.order,
    yearLabel: row.yearLabel,
    title: row.title,
    summary: row.summary,
    illustrationUrl: illustrationUrl ? mediaUrl(illustrationUrl, { width: 1200 }) : null,
    lantern: row.lanternX !== null && row.lanternY !== null ? { x: row.lanternX, y: row.lanternY } : null,
    publishState: row.publishState,
  };
}

function columnsFrom(input: ChapterInput) {
  return { ...input, body: sanitizeDoc(input.body) };
}

export async function createChapter(db: DB, input: ChapterInput, opts: { slug?: string } = {}): Promise<{ id: string; slug: string }> {
  const slug = await uniqueSlugIn(db, chapters, slugify(opts.slug ?? input.title));
  const [{ last }] = await db.select({ last: max(chapters.order) }).from(chapters);
  const [row] = await db
    .insert(chapters)
    .values({ ...columnsFrom(input), slug, order: (last ?? -1) + 1 })
    .returning({ id: chapters.id });
  await logActivity(db, { action: "create", entity: "chapter", entityId: row.id });
  return { id: row.id, slug };
}

export async function updateChapter(db: DB, id: string, input: ChapterInput): Promise<{ id: string; slug: string }> {
  const [row] = await db.update(chapters).set(columnsFrom(input)).where(eq(chapters.id, id)).returning({ slug: chapters.slug });
  if (!row) throw new Error(`Chapter ${id} not found`);
  await logActivity(db, { action: "update", entity: "chapter", entityId: id });
  return { id, slug: row.slug };
}

export async function deleteChapter(db: DB, id: string): Promise<void> {
  await db.delete(chapters).where(eq(chapters.id, id));
  await logActivity(db, { action: "delete", entity: "chapter", entityId: id });
}

export async function publishChapter(db: DB, id: string): Promise<void> {
  await db
    .update(chapters)
    .set({ publishState: "published", publishedAt: sql`coalesce(${chapters.publishedAt}, now())` })
    .where(eq(chapters.id, id));
  await logActivity(db, { action: "publish", entity: "chapter", entityId: id });
}

export async function unpublishChapter(db: DB, id: string): Promise<void> {
  await db.update(chapters).set({ publishState: "draft" }).where(eq(chapters.id, id));
  await logActivity(db, { action: "unpublish", entity: "chapter", entityId: id });
}

export function reorderChapters(db: DB, ids: string[]): Promise<void> {
  return reorder(db, chapters, ids);
}

const isPublic = () =>
  and(eq(chapters.publishState, "published"), isNotNull(chapters.publishedAt), lte(chapters.publishedAt, sql`now()`));

async function list(db: DB, where?: SQL): Promise<ChapterListItem[]> {
  const rows = await db
    .select({ chapter: chapters, url: media.url })
    .from(chapters)
    .leftJoin(media, eq(media.id, chapters.illustrationId))
    .where(where)
    .orderBy(asc(chapters.order));
  return rows.map((r) => toListItem(r.chapter, r.url));
}

export const listChaptersAdmin = (db: DB) => list(db);
export const listPublishedChapters = (db: DB) => list(db, isPublic());

export async function getPublishedChapterBySlug(db: DB, slug: string): Promise<ChapterDetail | null> {
  const [found] = await db
    .select({ chapter: chapters, url: media.url, alt: media.alt })
    .from(chapters)
    .leftJoin(media, eq(media.id, chapters.illustrationId))
    .where(and(isPublic(), eq(chapters.slug, slug)))
    .limit(1);
  if (!found) return null;
  return {
    ...toListItem(found.chapter, found.url),
    illustrationAlt: found.alt,
    body: sanitizeDoc((found.chapter.body as RichTextDoc | null) ?? { type: "doc", content: [] }),
  };
}

export async function getChapterForEdit(db: DB, id: string): Promise<ChapterForEdit | null> {
  const [row] = await db.select().from(chapters).where(eq(chapters.id, id)).limit(1);
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    publishState: row.publishState,
    title: row.title,
    yearLabel: row.yearLabel,
    summary: row.summary,
    body: (row.body as RichTextDoc | null) ?? { type: "doc", content: [{ type: "paragraph" }] },
    illustrationId: row.illustrationId,
    lanternX: row.lanternX,
    lanternY: row.lanternY,
  };
}

/** Settings → journey.mapImageId (Task 10 builds the Settings screen on the same key). */
export async function getJourneyMapImageId(db: DB): Promise<string | null> {
  const [row] = await db
    .select({ id: sql<string | null>`${settings.data}#>>'{journey,mapImageId}'` })
    .from(settings)
    .where(eq(settings.id, 1));
  return row?.id ?? null;
}

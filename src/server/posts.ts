import { and, desc, eq, isNotNull, lte, sql, type SQL } from "drizzle-orm";
import type { DB } from "@/db/client";
import { media, posts } from "@/db/schema";
import { mediaUrl } from "@/lib/media-url";
import { readingMinutes } from "@/lib/rich-text/reading-time";
import { sanitizeDoc, type RichTextDoc } from "@/lib/rich-text/sanitize";
import { slugify } from "@/lib/slug";
import type { PostCategory, PostInput } from "@/lib/validation/post";
import { logActivity } from "@/server/activity";
import { uniqueSlugIn } from "@/server/slugs";

export type PostStatus = "draft" | "scheduled" | "published";

export type PostListItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: PostCategory;
  tags: string[];
  coverUrl: string | null;
  readingMinutes: number;
  publishedAt: Date | null;
  updatedAt: Date;
  status: PostStatus;
};

export type PostDetail = PostListItem & { body: RichTextDoc; coverAlt: string | null };

export type PostForEdit = PostInput & { id: string; slug: string; status: PostStatus; publishedAt: Date | null };

type Row = typeof posts.$inferSelect;

function statusOf(row: Row): PostStatus {
  if (row.publishState === "draft") return "draft";
  return row.publishedAt && row.publishedAt.getTime() > Date.now() ? "scheduled" : "published";
}

function toListItem(row: Row, coverRawUrl: string | null): PostListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    tags: row.tags,
    coverUrl: coverRawUrl ? mediaUrl(coverRawUrl, { width: 1200 }) : null,
    readingMinutes: row.readingMinutes,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    status: statusOf(row),
  };
}

function columnsFrom(input: PostInput) {
  const body = sanitizeDoc(input.body);
  return {
    title: input.title,
    excerpt: input.excerpt,
    body,
    coverId: input.coverId,
    category: input.category,
    tags: input.tags,
    readingMinutes: readingMinutes(body),
  };
}

export async function createPost(db: DB, input: PostInput): Promise<{ id: string; slug: string }> {
  const slug = await uniqueSlugIn(db, posts, slugify(input.title));
  const [row] = await db
    .insert(posts)
    .values({ ...columnsFrom(input), slug })
    .returning({ id: posts.id });
  await logActivity(db, { action: "create", entity: "post", entityId: row.id });
  return { id: row.id, slug };
}

/** The slug stays stable so shared links keep working. */
export async function updatePost(db: DB, id: string, input: PostInput): Promise<{ id: string; slug: string }> {
  const [row] = await db.update(posts).set(columnsFrom(input)).where(eq(posts.id, id)).returning({ slug: posts.slug });
  if (!row) throw new Error(`Post ${id} not found`);
  await logActivity(db, { action: "update", entity: "post", entityId: id });
  return { id, slug: row.slug };
}

export async function deletePost(db: DB, id: string): Promise<void> {
  await db.delete(posts).where(eq(posts.id, id));
  await logActivity(db, { action: "delete", entity: "post", entityId: id });
}

/** Publishes now, or schedules for `at` (spec §11: schedulable publish date). */
export async function publishPost(db: DB, id: string, at: Date = new Date()): Promise<void> {
  await db.update(posts).set({ publishState: "published", publishedAt: at }).where(eq(posts.id, id));
  await logActivity(db, { action: "publish", entity: "post", entityId: id });
}

export async function unpublishPost(db: DB, id: string): Promise<void> {
  await db.update(posts).set({ publishState: "draft" }).where(eq(posts.id, id));
  await logActivity(db, { action: "unpublish", entity: "post", entityId: id });
}

const isPublic = () => and(eq(posts.publishState, "published"), isNotNull(posts.publishedAt), lte(posts.publishedAt, sql`now()`));

export async function listPostsAdmin(db: DB): Promise<PostListItem[]> {
  const rows = await db
    .select({ post: posts, coverUrl: media.url })
    .from(posts)
    .leftJoin(media, eq(media.id, posts.coverId))
    .orderBy(desc(posts.updatedAt));
  return rows.map((r) => toListItem(r.post, r.coverUrl));
}

export async function listPublishedPosts(
  db: DB,
  { category, tag }: { category?: PostCategory; tag?: string } = {},
): Promise<PostListItem[]> {
  const filters: SQL[] = [isPublic()!];
  if (category) filters.push(eq(posts.category, category));
  if (tag) filters.push(sql`${tag} = any(${posts.tags})`);
  const rows = await db
    .select({ post: posts, coverUrl: media.url })
    .from(posts)
    .leftJoin(media, eq(media.id, posts.coverId))
    .where(and(...filters))
    .orderBy(desc(posts.publishedAt));
  return rows.map((r) => toListItem(r.post, r.coverUrl));
}

async function detail(db: DB, where: SQL | undefined): Promise<PostDetail | null> {
  const [found] = await db
    .select({ post: posts, coverUrl: media.url, coverAlt: media.alt })
    .from(posts)
    .leftJoin(media, eq(media.id, posts.coverId))
    .where(where)
    .limit(1);
  if (!found) return null;
  return {
    ...toListItem(found.post, found.coverUrl),
    coverAlt: found.coverAlt,
    body: sanitizeDoc((found.post.body as RichTextDoc | null) ?? { type: "doc", content: [] }),
  };
}

export function getPublishedPostBySlug(db: DB, slug: string): Promise<PostDetail | null> {
  return detail(db, and(isPublic(), eq(posts.slug, slug)));
}

/** Drafts and scheduled posts too: only for the signed-in admin's preview. */
export function getPostForPreview(db: DB, id: string): Promise<PostDetail | null> {
  return detail(db, eq(posts.id, id));
}

/** Same as getPostForPreview, by slug (the preview page only knows the URL). */
export function getPostBySlugForPreview(db: DB, slug: string): Promise<PostDetail | null> {
  return detail(db, eq(posts.slug, slug));
}

export async function getPostForEdit(db: DB, id: string): Promise<PostForEdit | null> {
  const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    status: statusOf(row),
    publishedAt: row.publishedAt,
    title: row.title,
    excerpt: row.excerpt,
    body: (row.body as RichTextDoc | null) ?? { type: "doc", content: [{ type: "paragraph" }] },
    coverId: row.coverId,
    category: row.category,
    tags: row.tags,
  };
}

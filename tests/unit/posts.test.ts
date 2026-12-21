import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { posts } from "@/db/schema";
import { postInputSchema, type PostInput } from "@/lib/validation/post";
import {
  createPost,
  getPostForPreview,
  getPublishedPostBySlug,
  listPostsAdmin,
  listPublishedPosts,
  publishPost,
  unpublishPost,
  updatePost,
} from "@/server/posts";
import { createTestDb } from "../helpers/test-db";

const para = (t: string, marks?: unknown[]) => ({ type: "paragraph", content: [{ type: "text", text: t, ...(marks ? { marks } : {}) }] });

function input(overrides: Record<string, unknown> = {}): PostInput {
  return postInputSchema.parse({
    title: "Learning RAG",
    excerpt: "Notes from the course.",
    body: { type: "doc", content: [para("Hello world")] },
    category: "learning_notes",
    tags: [],
    ...overrides,
  });
}

describe("journal posts", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("keeps a draft out of public reads but shows it in preview", async () => {
    const { id, slug } = await createPost(db, input());
    expect(await getPublishedPostBySlug(db, slug)).toBeNull();
    expect(await listPublishedPosts(db)).toEqual([]);
    expect((await getPostForPreview(db, id))?.title).toBe("Learning RAG");
  });

  it("hides a post scheduled for the future until its time comes", async () => {
    const future = await createPost(db, input({ title: "Future" }));
    await publishPost(db, future.id, new Date(Date.now() + 86_400_000));
    expect(await getPublishedPostBySlug(db, future.slug)).toBeNull();
    expect((await listPostsAdmin(db))[0].status).toBe("scheduled");

    const past = await createPost(db, input({ title: "Past" }));
    await publishPost(db, past.id, new Date(Date.now() - 60_000));
    expect((await listPublishedPosts(db)).map((p) => p.title)).toEqual(["Past"]);
  });

  it("unpublishing hides a post again", async () => {
    const { id, slug } = await createPost(db, input());
    await publishPost(db, id);
    expect(await getPublishedPostBySlug(db, slug)).not.toBeNull();
    await unpublishPost(db, id);
    expect(await getPublishedPostBySlug(db, slug)).toBeNull();
  });

  it("gives a duplicate title a -2 slug", async () => {
    expect((await createPost(db, input())).slug).toBe("learning-rag");
    expect((await createPost(db, input())).slug).toBe("learning-rag-2");
  });

  it("normalizes tags to unique lower-case words", () => {
    expect(input({ tags: [" AI ", "ai", "RAG"] }).tags).toEqual(["ai", "rag"]);
  });

  it("stores reading time and strips unsafe links on save", async () => {
    const words = Array.from({ length: 450 }, () => "word").join(" ");
    const { id } = await createPost(
      db,
      input({ body: { type: "doc", content: [para(words), para("bad", [{ type: "link", attrs: { href: "javascript:alert(1)" } }])] } }),
    );
    const [row] = await db.select().from(posts).where(eq(posts.id, id));
    expect(row.readingMinutes).toBe(3);
    expect(JSON.stringify(row.body)).not.toContain("javascript:");
  });

  it("filters public posts by category and tag", async () => {
    const a = await createPost(db, input({ title: "A", category: "technical", tags: ["rag"] }));
    const b = await createPost(db, input({ title: "B", category: "reflection", tags: ["life"] }));
    await publishPost(db, a.id);
    await publishPost(db, b.id);
    expect((await listPublishedPosts(db, { category: "technical" })).map((p) => p.title)).toEqual(["A"]);
    expect((await listPublishedPosts(db, { tag: "life" })).map((p) => p.title)).toEqual(["B"]);
  });

  it("updates keep the slug stable", async () => {
    const { id, slug } = await createPost(db, input());
    await updatePost(db, id, input({ title: "Renamed" }));
    expect((await getPostForPreview(db, id))?.slug).toBe(slug);
  });
});

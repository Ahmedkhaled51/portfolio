import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { media, posts, projects } from "@/db/schema";
import { deleteMedia, listMedia, mediaUsage, replaceMedia, saveUploadedMedia } from "@/server/media";
import { asset, createMemoryStorage } from "../helpers/memory-storage";
import { createTestDb } from "../helpers/test-db";

const MB = 1024 * 1024;

describe("media data layer", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  async function save(publicId: string, overrides = {}, kind: "image" | "cv" = "image", alt = "A picture") {
    const mem = createMemoryStorage([asset(publicId, overrides)]);
    const result = await saveUploadedMedia(db, mem.storage, { publicId, kind, alt, tags: [], folder: null });
    return { result, mem };
  }

  it("rejects a 12 MB image after inspecting it, destroys it and saves nothing", async () => {
    const { result, mem } = await save("big", { bytes: 12 * MB });
    expect(result).toMatchObject({ ok: false, error: "VALIDATION", message: "Images must be 10 MB or smaller" });
    expect(mem.destroyed).toEqual(["big"]);
    expect(await db.select().from(media)).toHaveLength(0);
  });

  it("rejects an SVG", async () => {
    const { result } = await save("vector", { format: "svg" });
    expect(result).toMatchObject({ ok: false, error: "VALIDATION", message: "Use JPG, PNG, WebP or AVIF" });
  });

  it("rejects a PDF uploaded as an image", async () => {
    const { result } = await save("doc", { format: "pdf", resourceType: "raw" });
    expect(result).toMatchObject({ ok: false, error: "VALIDATION" });
  });

  it("accepts a 4 MB PDF as the CV", async () => {
    const { result } = await save("cv", { format: "pdf", bytes: 4 * MB, resourceType: "raw", width: null, height: null }, "cv", "CV 2026");
    expect(result).toMatchObject({ ok: true, data: { format: "pdf", alt: "CV 2026", usage: 0 } });
  });

  it("rejects a 6 MB PDF CV", async () => {
    const { result } = await save("cv", { format: "pdf", bytes: 6 * MB, resourceType: "raw" }, "cv", "CV");
    expect(result).toMatchObject({ ok: false, error: "VALIDATION", message: "PDFs must be 5 MB or smaller" });
  });

  it("requires alt text before touching storage", async () => {
    const mem = createMemoryStorage([asset("pic")]);
    const result = await saveUploadedMedia(db, mem.storage, { publicId: "pic", kind: "image", alt: "  ", tags: [], folder: null });
    expect(result).toMatchObject({ ok: false, error: "VALIDATION" });
    expect(mem.destroyed).toEqual([]);
  });

  it("returns NOT_FOUND when the asset was never uploaded", async () => {
    const mem = createMemoryStorage();
    const result = await saveUploadedMedia(db, mem.storage, { publicId: "ghost", kind: "image", alt: "x", tags: [], folder: null });
    expect(result).toMatchObject({ ok: false, error: "NOT_FOUND" });
  });

  it("blocks deleting media used as a cover and inside a post body", async () => {
    const { result, mem } = await save("cover");
    if (!result.ok) throw new Error("setup");
    const id = result.data.id;
    await db.insert(projects).values({ slug: "p", title: "P", category: "ai_engineering", coverId: id });
    await db.insert(posts).values({
      slug: "post",
      title: "Post",
      body: { type: "doc", content: [{ type: "paragraph" }, { type: "image", attrs: { mediaId: id, alt: "x" } }] },
    });

    expect((await mediaUsage(db, id)).count).toBe(2);
    expect(await deleteMedia(db, mem.storage, id)).toEqual({ ok: false, error: "IN_USE", message: "Used in 2 places" });
    expect(await db.select().from(media)).toHaveLength(1);
    expect(mem.destroyed).toEqual([]);
  });

  it("deletes unused media and destroys the stored asset", async () => {
    const { result, mem } = await save("loose");
    if (!result.ok) throw new Error("setup");
    expect(await deleteMedia(db, mem.storage, result.data.id)).toEqual({ ok: true, data: undefined });
    expect(await db.select().from(media)).toHaveLength(0);
    expect(mem.destroyed).toEqual(["loose"]);
  });

  it("replaces the file but keeps the same media id", async () => {
    const { result, mem } = await save("v1");
    if (!result.ok) throw new Error("setup");
    mem.add(asset("v2", { width: 1600 }));
    const replaced = await replaceMedia(db, mem.storage, result.data.id, "v2");
    expect(replaced).toMatchObject({ ok: true, data: { id: result.data.id, publicId: "v2", width: 1600 } });
    expect(mem.destroyed).toEqual(["v1"]);
  });

  it("lists media with usage counts and filters by text", async () => {
    await save("one", {}, "image", "Defence day photo");
    await save("two", {}, "image", "Laptop");
    const all = await listMedia(db);
    expect(all).toHaveLength(2);
    expect(all.every((m) => m.usage === 0)).toBe(true);
    expect((await listMedia(db, { query: "defence" })).map((m) => m.alt)).toEqual(["Defence day photo"]);
  });
});

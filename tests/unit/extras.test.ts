import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { parseExtraPayload } from "@/lib/validation/extras";
import { deleteExtra, listExtras, reorderExtras, saveExtra } from "@/server/extras";
import { createTestDb } from "../helpers/test-db";

describe("extras", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("validates each kind's payload", () => {
    expect(parseExtraPayload("watchlist", { title: "Dune", format: "book", watched: false }).success).toBe(false);
    expect(parseExtraPayload("watchlist", { title: "Dune", format: "film", watched: false }).success).toBe(true);
    expect(parseExtraPayload("learning", { topic: "RAG", url: "http://x.test" }).success).toBe(false);
    expect(parseExtraPayload("snippet", { title: "Stars", language: "cpp", code: "" }).success).toBe(false);
    expect(parseExtraPayload("secret_journal", { title: "Stickers", body: "🌿", sticker: "🌿" }).success).toBe(true);
  });

  it("stores photos he took: an image is required, caption and place are optional", async () => {
    const mediaId = "7f1c2a4e-8a5b-4c1d-9e2f-1a2b3c4d5e6f";
    expect(parseExtraPayload("photo", { caption: "No image" }).success).toBe(false);
    const parsed = parseExtraPayload("photo", { mediaId, caption: "Golden hour", place: "Alexandria" });
    expect(parsed.success).toBe(true);
    await saveExtra(db, "photo", { mediaId, caption: "Golden hour", place: "Alexandria" });
    expect((await listExtras(db, "photo"))[0].payload).toMatchObject({ caption: "Golden hour", place: "Alexandria" });
  });

  it("keeps a single snippet: saving another replaces it", async () => {
    await saveExtra(db, "snippet", { title: "Stars v1", language: "cpp", code: "for(;;){}" });
    await saveExtra(db, "snippet", { title: "Stars v2", language: "cpp", code: "for(int i=0;i<n;i++){}" });
    const snippets = await listExtras(db, "snippet");
    expect(snippets).toHaveLength(1);
    expect(snippets[0].payload).toMatchObject({ title: "Stars v2" });
  });

  it("orders each kind independently", async () => {
    const a = await saveExtra(db, "watchlist", { title: "A", format: "series", watched: false });
    const b = await saveExtra(db, "watchlist", { title: "B", format: "film", watched: true });
    await saveExtra(db, "learning", { topic: "LangGraph" });
    await reorderExtras(db, "watchlist", [b.id, a.id]);
    expect((await listExtras(db, "watchlist")).map((e) => e.payload.title)).toEqual(["B", "A"]);
    expect((await listExtras(db, "learning")).map((e) => e.payload.topic)).toEqual(["LangGraph"]);
  });

  it("updates in place and deletes", async () => {
    const { id } = await saveExtra(db, "learning", { topic: "FastAPI" });
    await saveExtra(db, "learning", { topic: "FastAPI", note: "Mini-RAG backend" }, id);
    expect((await listExtras(db, "learning"))[0].payload.note).toBe("Mini-RAG backend");
    await deleteExtra(db, id);
    expect(await listExtras(db, "learning")).toEqual([]);
  });
});

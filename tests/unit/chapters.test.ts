import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { media, settings } from "@/db/schema";
import { chapterInputSchema, type ChapterInput } from "@/lib/validation/chapter";
import {
  createChapter,
  getJourneyMapImageId,
  getPublishedChapterBySlug,
  listChaptersAdmin,
  listPublishedChapters,
  publishChapter,
  reorderChapters,
  unpublishChapter,
} from "@/server/chapters";
import { createTestDb } from "../helpers/test-db";

const input = (overrides: Record<string, unknown> = {}): ChapterInput =>
  chapterInputSchema.parse({ title: "The Detour", yearLabel: "2021", summary: "", body: { type: "doc", content: [] }, ...overrides });

describe("journey chapters", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("rejects lantern positions outside the map", () => {
    expect(chapterInputSchema.safeParse({ ...input(), lanternX: 1.2, lanternY: 0.5 }).success).toBe(false);
  });

  it("needs both lantern coordinates or neither", () => {
    expect(chapterInputSchema.safeParse({ ...input(), lanternX: 0.4, lanternY: null }).success).toBe(false);
    expect(chapterInputSchema.safeParse({ ...input(), lanternX: 0.4, lanternY: 0.6 }).success).toBe(true);
  });

  it("appends new chapters at the end and persists a new order", async () => {
    const a = await createChapter(db, input({ title: "Prologue" }));
    const b = await createChapter(db, input({ title: "One Loop" }));
    expect((await listChaptersAdmin(db)).map((c) => c.title)).toEqual(["Prologue", "One Loop"]);
    await reorderChapters(db, [b.id, a.id]);
    expect((await listChaptersAdmin(db)).map((c) => c.title)).toEqual(["One Loop", "Prologue"]);
  });

  it("keeps drafts private and publishes in order", async () => {
    const a = await createChapter(db, input({ title: "First Flight" }));
    expect(await listPublishedChapters(db)).toEqual([]);
    await publishChapter(db, a.id);
    expect((await listPublishedChapters(db)).map((c) => c.slug)).toEqual(["first-flight"]);
    expect((await getPublishedChapterBySlug(db, "first-flight"))?.title).toBe("First Flight");
    await unpublishChapter(db, a.id);
    expect(await getPublishedChapterBySlug(db, "first-flight")).toBeNull();
  });

  it("reads the journey map image from settings", async () => {
    expect(await getJourneyMapImageId(db)).toBeNull();
    const [m] = await db
      .insert(media)
      .values({ cloudinaryPublicId: "map", url: "https://res.cloudinary.com/d/image/upload/map.png", format: "png", bytes: 1, alt: "Map" })
      .returning({ id: media.id });
    await db.insert(settings).values({ id: 1, data: { journey: { mapImageId: m.id } } });
    expect(await getJourneyMapImageId(db)).toBe(m.id);
  });
});

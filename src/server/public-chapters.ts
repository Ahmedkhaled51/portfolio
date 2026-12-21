import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import { getPublishedChapterBySlug, listPublishedChapters, type ChapterDetail, type ChapterListItem } from "@/server/chapters";

/** Cached public reads for the Journey (Plan 4). Admin actions call updateTag("chapters"). */
export async function getPublicChapters(): Promise<ChapterListItem[]> {
  "use cache";
  cacheTag("chapters");
  cacheLife("hours");
  return listPublishedChapters(getDb());
}

export async function getPublicChapter(slug: string): Promise<ChapterDetail | null> {
  "use cache";
  cacheTag("chapters");
  cacheLife("hours");
  return getPublishedChapterBySlug(getDb(), slug);
}

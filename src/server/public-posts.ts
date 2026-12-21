import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import type { PostCategory } from "@/lib/validation/post";
import { getPublishedPostBySlug, listPublishedPosts, type PostDetail, type PostListItem } from "@/server/posts";

/**
 * Cached public reads. Admin actions call updateTag("posts"); the 1-hour life also
 * lets scheduled posts appear on time without a publish action (spec §17b).
 */
export async function getPublicPosts(filters: { category?: PostCategory; tag?: string } = {}): Promise<PostListItem[]> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return listPublishedPosts(getDb(), filters);
}

export async function getPublicPost(slug: string): Promise<PostDetail | null> {
  "use cache";
  cacheTag("posts");
  cacheLife("hours");
  return getPublishedPostBySlug(getDb(), slug);
}

"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { postInputSchema } from "@/lib/validation/post";
import { asAdmin } from "@/server/admin-action";
import { checkMediaRefs } from "@/server/media";
import { createPost, deletePost, publishPost, unpublishPost, updatePost } from "@/server/posts";

const POSTS_TAG = "posts";

export async function savePostAction(id: string | null, values: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  return asAdmin(async () => {
    const parsed = postInputSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const issues = await checkMediaRefs(db, [{ path: "coverId", id: parsed.data.coverId, kind: "image" }]);
    if (issues.length) return { ok: false, error: "VALIDATION", issues };
    const data = id ? await updatePost(db, id, parsed.data) : await createPost(db, parsed.data);
    updateTag(POSTS_TAG);
    return { ok: true, data };
  });
}

const publishAtSchema = z.iso.datetime({ offset: true }).optional();

/** Publish now, or schedule when `at` (ISO date-time) is given. */
export async function publishPostAction(id: string, at?: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    const when = publishAtSchema.safeParse(at);
    if (!when.success) return { ok: false, error: "VALIDATION", message: "Pick a valid date and time" };
    await publishPost(getDb(), id, when.data ? new Date(when.data) : new Date());
    updateTag(POSTS_TAG);
    return { ok: true, data: undefined };
  });
}

export async function unpublishPostAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await unpublishPost(getDb(), id);
    updateTag(POSTS_TAG);
    return { ok: true, data: undefined };
  });
}

export async function deletePostAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await deletePost(getDb(), id);
    updateTag(POSTS_TAG);
    return { ok: true, data: undefined };
  });
}

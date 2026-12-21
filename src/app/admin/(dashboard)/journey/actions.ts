"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { chapterInputSchema } from "@/lib/validation/chapter";
import { asAdmin } from "@/server/admin-action";
import {
  createChapter,
  deleteChapter,
  publishChapter,
  reorderChapters,
  unpublishChapter,
  updateChapter,
} from "@/server/chapters";
import { checkMediaRefs } from "@/server/media";

const CHAPTERS_TAG = "chapters";

export async function saveChapterAction(id: string | null, values: unknown): Promise<ActionResult<{ id: string; slug: string }>> {
  return asAdmin(async () => {
    const parsed = chapterInputSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const issues = await checkMediaRefs(db, [{ path: "illustrationId", id: parsed.data.illustrationId, kind: "image" }]);
    if (issues.length) return { ok: false, error: "VALIDATION", issues };
    const data = id ? await updateChapter(db, id, parsed.data) : await createChapter(db, parsed.data);
    updateTag(CHAPTERS_TAG);
    return { ok: true, data };
  });
}

export async function setChapterPublishedAction(id: string, published: boolean): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await (published ? publishChapter : unpublishChapter)(getDb(), id);
    updateTag(CHAPTERS_TAG);
    return { ok: true, data: undefined };
  });
}

export async function deleteChapterAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await deleteChapter(getDb(), id);
    updateTag(CHAPTERS_TAG);
    return { ok: true, data: undefined };
  });
}

export async function reorderChaptersAction(ids: string[]): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!Array.isArray(ids) || ids.some((i) => typeof i !== "string")) return { ok: false, error: "VALIDATION" };
    await reorderChapters(getDb(), ids);
    updateTag(CHAPTERS_TAG);
    return { ok: true, data: undefined };
  });
}

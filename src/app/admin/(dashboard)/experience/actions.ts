"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { experienceInputSchema } from "@/lib/validation/experience";
import { asAdmin } from "@/server/admin-action";
import { createExperience, deleteExperience, reorderExperience, updateExperience } from "@/server/experience";
import { checkMediaRefs } from "@/server/media";

const TAG = "experience";

export async function saveExperienceAction(id: string | null, values: unknown): Promise<ActionResult<{ id: string }>> {
  return asAdmin(async () => {
    const parsed = experienceInputSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const issues = await checkMediaRefs(db, [{ path: "mediaId", id: parsed.data.mediaId, kind: "image" }]);
    if (issues.length) return { ok: false, error: "VALIDATION", issues };
    const data = id ? await updateExperience(db, id, parsed.data) : await createExperience(db, parsed.data);
    updateTag(TAG);
    return { ok: true, data };
  });
}

export async function deleteExperienceAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await deleteExperience(getDb(), id);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

export async function reorderExperienceAction(ids: string[]): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!Array.isArray(ids) || ids.some((i) => typeof i !== "string")) return { ok: false, error: "VALIDATION" };
    await reorderExperience(getDb(), ids);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

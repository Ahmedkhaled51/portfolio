"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { projectInputSchema } from "@/lib/validation/project";
import { createProject, deleteProject, setPublishState, updateProject, type PublishState } from "@/server/projects";
import { asAdmin } from "@/server/admin-action";
import { checkMediaRefs } from "@/server/media";
import { reorder } from "@/server/ordering";
import { projects } from "@/db/schema";

const PROJECTS_TAG = "projects";

export async function saveProjectAction(
  id: string | null,
  values: unknown,
): Promise<ActionResult<{ id: string; slug: string }>> {
  return asAdmin(async () => {
    const parsed = projectInputSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const mediaIssues = await checkMediaRefs(db, [
      { path: "coverId", id: parsed.data.coverId, kind: "image" },
      { path: "architectureImageId", id: parsed.data.architectureImageId, kind: "image" },
      ...parsed.data.gallery.map((g, i) => ({ path: `gallery.${i}.mediaId`, id: g.mediaId, kind: "image" as const })),
    ]);
    if (mediaIssues.length > 0) return { ok: false, error: "VALIDATION", issues: mediaIssues };
    const data = id ? { id, ...(await updateProject(db, id, parsed.data)) } : await createProject(db, parsed.data);
    updateTag(PROJECTS_TAG);
    return { ok: true, data };
  });
}

export async function deleteProjectAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await deleteProject(getDb(), id);
    updateTag(PROJECTS_TAG);
    return { ok: true, data: undefined };
  });
}

export async function setPublishStateAction(id: string, state: PublishState): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await setPublishState(getDb(), id, state);
    updateTag(PROJECTS_TAG);
    return { ok: true, data: undefined };
  });
}

export async function reorderProjectsAction(ids: string[]): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) return { ok: false, error: "VALIDATION" };
    await reorder(getDb(), projects, ids);
    updateTag(PROJECTS_TAG);
    return { ok: true, data: undefined };
  });
}

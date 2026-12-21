"use server";

import { inArray } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db/client";
import { projects } from "@/db/schema";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { skillInputSchema } from "@/lib/validation/skill";
import { asAdmin } from "@/server/admin-action";
import { deleteSkill, renameGroup, reorderSkills, saveSkill } from "@/server/skills";

const TAG = "skills";

export async function saveSkillAction(id: string | null, values: unknown): Promise<ActionResult<{ id: string }>> {
  return asAdmin(async () => {
    const parsed = skillInputSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    if (parsed.data.projectIds.length) {
      const found = await db.select({ id: projects.id }).from(projects).where(inArray(projects.id, parsed.data.projectIds));
      if (found.length !== parsed.data.projectIds.length) {
        return { ok: false, error: "VALIDATION", issues: [{ path: "projectIds", message: "A linked project no longer exists" }] };
      }
    }
    const data = await saveSkill(db, parsed.data, id ?? undefined);
    updateTag(TAG);
    return { ok: true, data };
  });
}

export async function deleteSkillAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await deleteSkill(getDb(), id);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

export async function reorderSkillsAction(ids: string[]): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!Array.isArray(ids) || ids.some((i) => typeof i !== "string")) return { ok: false, error: "VALIDATION" };
    await reorderSkills(getDb(), ids);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

const groupName = z.string().trim().min(1).max(40);

export async function renameGroupAction(from: string, to: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    const parsed = groupName.safeParse(to);
    if (!parsed.success) return { ok: false, error: "VALIDATION", message: "Group names need 1–40 characters" };
    await renameGroup(getDb(), from, parsed.data);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

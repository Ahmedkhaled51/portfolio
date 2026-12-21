"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { profileInputSchema } from "@/lib/validation/profile";
import { asAdmin } from "@/server/admin-action";
import { checkMediaRefs } from "@/server/media";
import { saveProfile } from "@/server/profile";

export async function saveProfileAction(values: unknown): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    const parsed = profileInputSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const issues = await checkMediaRefs(db, [{ path: "cvMediaId", id: parsed.data.cvMediaId, kind: "cv" }]);
    if (issues.length) return { ok: false, error: "VALIDATION", issues };
    await saveProfile(db, parsed.data);
    updateTag("profile");
    return { ok: true, data: undefined };
  });
}

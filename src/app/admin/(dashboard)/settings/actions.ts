"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { settingsSchema } from "@/lib/validation/settings";
import { asAdmin } from "@/server/admin-action";
import { checkMediaRefs } from "@/server/media";
import { saveSettings } from "@/server/settings";

export async function saveSettingsAction(values: unknown): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    const parsed = settingsSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const issues = await checkMediaRefs(db, [
      { path: "seo.socialImageId", id: parsed.data.seo.socialImageId, kind: "image" },
      { path: "journey.mapImageId", id: parsed.data.journey.mapImageId, kind: "image" },
    ]);
    if (issues.length) return { ok: false, error: "VALIDATION", issues };
    await saveSettings(db, parsed.data);
    updateTag("settings");
    return { ok: true, data: undefined };
  });
}

"use server";

import { updateTag } from "next/cache";
import { getDb } from "@/db/client";
import { toFieldIssues, type ActionResult } from "@/lib/action-result";
import { EXTRA_KINDS, parseExtraPayload, type ExtraKind } from "@/lib/validation/extras";
import { asAdmin } from "@/server/admin-action";
import { deleteExtra, reorderExtras, saveExtra } from "@/server/extras";
import { checkMediaRefs } from "@/server/media";

const TAG = "extras";
const isKind = (k: unknown): k is ExtraKind => typeof k === "string" && (EXTRA_KINDS as string[]).includes(k);

export async function saveExtraAction(kind: ExtraKind, payload: unknown, id?: string): Promise<ActionResult<{ id: string }>> {
  return asAdmin(async () => {
    if (!isKind(kind)) return { ok: false, error: "VALIDATION" };
    const parsed = parseExtraPayload(kind, payload);
    if (!parsed.success) return { ok: false, error: "VALIDATION", issues: toFieldIssues(parsed.error.issues) };
    const db = getDb();
    const mediaId = (parsed.data as { mediaId?: string }).mediaId ?? null;
    const issues = await checkMediaRefs(db, [{ path: "mediaId", id: mediaId, kind: "image" }]);
    if (issues.length) return { ok: false, error: "VALIDATION", issues };
    const data = await saveExtra(db, kind, parsed.data as Record<string, unknown>, id);
    updateTag(TAG);
    return { ok: true, data };
  });
}

export async function deleteExtraAction(id: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    await deleteExtra(getDb(), id);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

export async function reorderExtrasAction(kind: ExtraKind, ids: string[]): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!isKind(kind) || !Array.isArray(ids) || ids.some((i) => typeof i !== "string")) return { ok: false, error: "VALIDATION" };
    await reorderExtras(getDb(), kind, ids);
    updateTag(TAG);
    return { ok: true, data: undefined };
  });
}

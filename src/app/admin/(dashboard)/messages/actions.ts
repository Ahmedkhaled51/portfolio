"use server";

import { z } from "zod";
import { getDb } from "@/db/client";
import type { ActionResult } from "@/lib/action-result";
import { asAdmin } from "@/server/admin-action";
import { deleteMessage, setMessageRead } from "@/server/messages";

const id = z.uuid();

export async function setMessageReadAction(messageId: string, read: boolean): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!id.safeParse(messageId).success || typeof read !== "boolean") return { ok: false, error: "VALIDATION" };
    await setMessageRead(getDb(), messageId, read);
    return { ok: true, data: undefined };
  });
}

export async function deleteMessageAction(messageId: string): Promise<ActionResult<void>> {
  return asAdmin(async () => {
    if (!id.safeParse(messageId).success) return { ok: false, error: "VALIDATION" };
    await deleteMessage(getDb(), messageId);
    return { ok: true, data: undefined };
  });
}

import { unstable_rethrow } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { requireAdmin, UnauthorizedError } from "@/server/require-admin";

/**
 * Runs `fn` only for the signed-in admin (with 2FA). An expired session becomes
 * `{ ok: false, error: "UNAUTHORIZED" }`, never a throw, so forms keep their values.
 * An unexpected failure inside `fn` (database down, record deleted in another tab) is
 * logged and becomes `{ ok: false, error: "SERVER", message }`, so the form can say so
 * instead of hanging. Next's own control-flow errors (redirect, notFound) pass through.
 */
export async function asAdmin<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof UnauthorizedError) return { ok: false, error: "UNAUTHORIZED" };
    throw error;
  }
  try {
    return await fn();
  } catch (error) {
    unstable_rethrow(error);
    console.error("[admin action] unexpected failure", error);
    return { ok: false, error: "SERVER", message: SERVER_MESSAGE };
  }
}

export const SERVER_MESSAGE = "Something went wrong on the server. Your changes are still here; try saving again.";

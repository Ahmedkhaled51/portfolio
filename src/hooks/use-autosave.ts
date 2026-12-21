"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/lib/action-result";

export type AutosaveStatus = "idle" | "saving" | "saved" | "error" | "unauthorized";

/**
 * Saves every `intervalMs` while `enabled`. After UNAUTHORIZED it stops until
 * `enabled` turns false and true again, so an expired session shows one banner,
 * not a toast every 10 s.
 */
export function useAutosave({
  enabled,
  intervalMs = 10_000,
  save,
}: {
  enabled: boolean;
  intervalMs?: number;
  save: () => Promise<ActionResult<unknown>>;
}): { status: AutosaveStatus; lastSavedAt: Date | null } {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const saveRef = useRef(save);
  const stoppedRef = useRef(false);

  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(() => {
    if (!enabled) {
      stoppedRef.current = false;
      return;
    }
    if (stoppedRef.current) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      if (stoppedRef.current) return;
      setStatus("saving");
      const result = await saveRef.current();
      if (cancelled) return;
      if (result.ok) {
        setStatus("saved");
        setLastSavedAt(new Date());
      } else if (result.error === "UNAUTHORIZED") {
        stoppedRef.current = true;
        setStatus("unauthorized");
        clearInterval(timer);
      } else {
        setStatus("error");
      }
    }, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled, intervalMs]);

  return { status, lastSavedAt };
}

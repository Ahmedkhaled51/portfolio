"use client";

import { useSyncExternalStore } from "react";

const KEY = "calm-mode";
const listeners = new Set<() => void>();

function read(): boolean {
  return typeof window !== "undefined" && window.localStorage.getItem(KEY) === "1";
}

function apply(on: boolean) {
  document.documentElement.toggleAttribute("data-calm", on);
}

/** Calm mode (spec §7): dims the room and stops all ambient motion. Remembered in localStorage. */
export function useCalmMode(): [boolean, () => void] {
  const calm = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      apply(read());
      return () => listeners.delete(onChange);
    },
    read,
    () => false,
  );
  const toggle = () => {
    const next = !read();
    window.localStorage.setItem(KEY, next ? "1" : "0");
    apply(next);
    listeners.forEach((l) => l());
  };
  return [calm, toggle];
}

/** The footer version of the lamp switch (the same setting). */
export function CalmToggle() {
  const [calm, toggle] = useCalmMode();
  return (
    <button type="button" onClick={toggle} aria-pressed={calm} className="hover:text-lantern-400">
      {calm ? "☀ Normal mode" : "🌙 Calm mode"}
    </button>
  );
}

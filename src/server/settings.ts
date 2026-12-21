import { eq } from "drizzle-orm";
import type { DB } from "@/db/client";
import { settings } from "@/db/schema";
import { DEFAULT_SETTINGS, SETTINGS_SECTIONS, settingsSchema, type Settings } from "@/lib/validation/settings";
import { logActivity } from "@/server/activity";

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Stored JSON merged over the defaults. Unknown sections and keys are dropped;
 * a stored value that no longer validates falls back to its default (key by key),
 * so one bad value never takes down the whole site.
 */
export function mergeSettings(stored: unknown): Settings {
  const source = isObject(stored) ? stored : {};
  const out: Record<string, unknown> = {};
  for (const [name, schema] of Object.entries(SETTINGS_SECTIONS)) {
    const defaults = DEFAULT_SETTINGS[name as keyof Settings] as Record<string, unknown>;
    const section = isObject(source[name]) ? (source[name] as Record<string, unknown>) : {};
    const merged: Record<string, unknown> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (!(key in section)) continue;
      const fieldSchema = (schema.shape as Record<string, { safeParse: (v: unknown) => { success: boolean; data?: unknown } }>)[key];
      const candidate = isObject(defaults[key]) && isObject(section[key]) ? { ...defaults[key], ...section[key] } : section[key];
      const parsed = fieldSchema.safeParse(candidate);
      if (parsed.success) merged[key] = parsed.data;
    }
    out[name] = merged;
  }
  return settingsSchema.parse(out);
}

export async function getSettings(db: DB): Promise<Settings> {
  const [row] = await db.select({ data: settings.data }).from(settings).where(eq(settings.id, 1)).limit(1);
  return mergeSettings(row?.data);
}

/** Upserts row 1 with a validated settings object. (The action calls updateTag("settings").) */
export async function saveSettings(db: DB, input: Settings): Promise<void> {
  const data = settingsSchema.parse(input) as unknown as Record<string, unknown>;
  await db.insert(settings).values({ id: 1, data }).onConflictDoUpdate({ target: settings.id, set: { data } });
  await logActivity(db, { action: "update", entity: "settings", entityId: "1" });
}

import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { settings } from "@/db/schema";
import { DEFAULT_SETTINGS, settingsSchema } from "@/lib/validation/settings";
import { getJourneyMapImageId } from "@/server/chapters";
import { getSettings, saveSettings } from "@/server/settings";
import { createTestDb } from "../helpers/test-db";

describe("settings", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("returns the defaults on an empty database", async () => {
    const s = await getSettings(db);
    expect(s).toEqual(DEFAULT_SETTINGS);
    expect(s.seo.titleTemplate).toBe("%s · Ahmed Khaled");
    expect(s.hotspots.labels.coffee).toBe("Let's grab a coffee");
    expect(s.nav).toEqual({ projects: true, journal: true, journey: true, about: true, contact: true });
    expect(s.contact.notifyByEmail).toBe(false);
  });

  it("merges a partial stored JSON over the defaults", async () => {
    await db.insert(settings).values({ id: 1, data: { footer: { text: "Made with tea" }, nav: { journal: false } } });
    const s = await getSettings(db);
    expect(s.footer.text).toBe("Made with tea");
    expect(s.nav.journal).toBe(false);
    expect(s.nav.projects).toBe(true);
    expect(s.seo).toEqual(DEFAULT_SETTINGS.seo);
  });

  it("drops unknown sections and keys from the stored JSON", async () => {
    await db.insert(settings).values({ id: 1, data: { legacy: { x: 1 }, footer: { text: "Hi", color: "red" } } });
    const s = (await getSettings(db)) as unknown as Record<string, unknown>;
    expect(s.legacy).toBeUndefined();
    expect(s.footer).toEqual({ text: "Hi" });
  });

  it("falls back to the default for a stored value that no longer validates", async () => {
    await db.insert(settings).values({ id: 1, data: { seo: { titleTemplate: "no placeholder" } } });
    expect((await getSettings(db)).seo.titleTemplate).toBe("%s · Ahmed Khaled");
  });

  it("refuses a title template without %s", () => {
    const r = settingsSchema.safeParse({ ...DEFAULT_SETTINGS, seo: { ...DEFAULT_SETTINGS.seo, titleTemplate: "Ahmed" } });
    expect(r.success).toBe(false);
  });

  it("saves (upsert row 1) and keeps the journey.mapImageId key path that chapters read", async () => {
    const mapId = "7f1c2a4e-8a5b-4c1d-9e2f-1a2b3c4d5e6f";
    await saveSettings(db, settingsSchema.parse({ ...DEFAULT_SETTINGS, footer: { text: "One" } }));
    await saveSettings(db, settingsSchema.parse({ ...DEFAULT_SETTINGS, footer: { text: "Two" }, journey: { mapImageId: mapId } }));
    expect((await getSettings(db)).footer.text).toBe("Two");
    expect(await db.select().from(settings)).toHaveLength(1);
    expect(await getJourneyMapImageId(db)).toBe(mapId);
  });
});

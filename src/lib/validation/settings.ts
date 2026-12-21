import { z } from "zod";

const uuidOrNull = z.uuid().nullable().default(null);

const seo = z.object({
  titleTemplate: z
    .string()
    .trim()
    .max(80)
    .refine((v) => v.includes("%s"), "Must contain %s (where the page title goes)")
    .default("%s · Ahmed Khaled"),
  description: z.string().trim().max(200).default("Turning Data into Decisions. Building AI for a Smarter Future."),
  socialImageId: uuidOrNull,
});
const nav = z.object({
  projects: z.boolean().default(true),
  journal: z.boolean().default(true),
  journey: z.boolean().default(true),
  about: z.boolean().default(true),
  contact: z.boolean().default(true),
});
const footer = z.object({ text: z.string().trim().max(200).default("") });
const contact = z.object({ notifyByEmail: z.boolean().default(false) });
const availabilityPill = z.object({ show: z.boolean().default(true) });
const hotspotLabel = (fallback: string) => z.string().trim().min(1, "A label is required").max(40).default(fallback);
const hotspots = z.object({
  labels: z
    .object({
      map: hotspotLabel("My journey"),
      laptop: hotspotLabel("Projects"),
      journal: hotspotLabel("Journal"),
      me: hotspotLabel("About me"),
      coffee: hotspotLabel("Let's grab a coffee"),
    })
    .prefault({}),
});
const journey = z.object({ mapImageId: uuidOrNull });

/** Each section, so stored JSON can be repaired section by section and key by key. */
export const SETTINGS_SECTIONS = { seo, nav, footer, contact, availabilityPill, hotspots, journey } as const;

export const settingsSchema = z.object({
  seo: seo.prefault({}),
  nav: nav.prefault({}),
  footer: footer.prefault({}),
  contact: contact.prefault({}),
  availabilityPill: availabilityPill.prefault({}),
  hotspots: hotspots.prefault({}),
  journey: journey.prefault({}),
});

export type Settings = z.output<typeof settingsSchema>;
export const DEFAULT_SETTINGS: Settings = settingsSchema.parse({});

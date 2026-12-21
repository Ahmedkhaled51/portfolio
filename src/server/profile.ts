import { eq } from "drizzle-orm";
import type { DB } from "@/db/client";
import { profile } from "@/db/schema";
import type { ProfileInput } from "@/lib/validation/profile";
import { logActivity } from "@/server/activity";
import { getMediaItem, type MediaItem } from "@/server/media";

export type Profile = ProfileInput & { cv: MediaItem | null };

const EMPTY: ProfileInput = {
  name: "",
  headline: "",
  about: "",
  careerGoals: "",
  available: true,
  availabilityText: "",
  preferredRoles: [],
  contactEmail: "",
  socialLinks: [],
  cvMediaId: null,
};

/** The single profile row, or empty defaults when it doesn't exist yet. `cv` is the CV media row. */
export async function getProfile(db: DB): Promise<Profile> {
  const [row] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
  if (!row) return { ...EMPTY, cv: null };
  const values: ProfileInput = {
    name: row.name,
    headline: row.headline,
    about: row.about,
    careerGoals: row.careerGoals,
    available: row.available,
    availabilityText: row.availabilityText,
    preferredRoles: row.preferredRoles,
    contactEmail: row.contactEmail,
    socialLinks: row.socialLinks,
    cvMediaId: row.cvMediaId,
  };
  return { ...values, cv: row.cvMediaId ? await getMediaItem(db, row.cvMediaId) : null };
}

/** Upserts row 1. (The action checks the CV is a PDF and calls updateTag("profile").) */
export async function saveProfile(db: DB, input: ProfileInput): Promise<void> {
  await db.insert(profile).values({ id: 1, ...input }).onConflictDoUpdate({ target: profile.id, set: input });
  await logActivity(db, { action: "update", entity: "profile", entityId: "1" });
}

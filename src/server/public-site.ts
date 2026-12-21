import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import type { ExtraKind } from "@/lib/validation/extras";
import type { Settings } from "@/lib/validation/settings";
import { listExperience } from "@/server/experience";
import { listExtras, listPhotos } from "@/server/extras";
import { getProfile, type Profile } from "@/server/profile";
import { getSettings } from "@/server/settings";
import { listSkills } from "@/server/skills";

/** Cached public reads for the site shell and pages. Admin actions refresh them with updateTag(<tag>). */
import { getMediaItem } from "@/server/media";

export async function getPublicProfile(): Promise<Profile> {
  "use cache";
  cacheTag("profile", "media");
  cacheLife("hours");
  return getProfile(getDb());
}

export async function getPublicSettings(): Promise<Settings> {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  return getSettings(getDb());
}

export async function getPublicExperience() {
  "use cache";
  cacheTag("experience");
  cacheLife("hours");
  return listExperience(getDb());
}

export async function getPublicSkills() {
  "use cache";
  cacheTag("skills", "projects");
  cacheLife("hours");
  return listSkills(getDb());
}

export async function getPublicExtras(kind: ExtraKind) {
  "use cache";
  cacheTag("extras");
  cacheLife("hours");
  return listExtras(getDb(), kind);
}

export async function getPublicPhotos() {
  "use cache";
  cacheTag("extras", "media");
  cacheLife("hours");
  return listPhotos(getDb());
}

/** URL of one media item (e.g. the journey map art chosen in Settings), or null. */
export async function getPublicMediaUrl(id: string | null) {
  "use cache";
  cacheTag("media");
  cacheLife("hours");
  if (!id) return null;
  return (await getMediaItem(getDb(), id))?.url ?? null;
}

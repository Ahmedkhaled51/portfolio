import { and, eq, inArray } from "drizzle-orm";
import type { DB } from "@/db/client";
import { chapters, experienceItems, profile, projects, settings, skills } from "@/db/schema";
import { chapterInputSchema } from "@/lib/validation/chapter";
import { experienceInputSchema } from "@/lib/validation/experience";
import { DEFAULT_SETTINGS } from "@/lib/validation/settings";
import { skillInputSchema } from "@/lib/validation/skill";
import { createChapter } from "@/server/chapters";
import { createExperience } from "@/server/experience";
import { saveSkill } from "@/server/skills";
import { chapterDrafts } from "./chapter-drafts";
import { chapterSeeds } from "./chapters";
import { experienceSeeds } from "./experience";
import { skillSeeds } from "./skills";
import { projectInputSchema } from "@/lib/validation/project";
import { createProject, setPublishState } from "@/server/projects";
import { profileSeed } from "./profile";
import { projectSeeds } from "./projects";

/**
 * Idempotent: a project or chapter whose slug already exists is skipped, experience
 * matches on type + title + organization, skills on group + name, and the profile and
 * settings are only inserted when missing, so edits made in the admin are never overwritten.
 */
export async function seedContent(db: DB): Promise<{ created: string[]; skipped: string[] }> {
  const created: string[] = [];
  const skipped: string[] = [];

  for (const seed of projectSeeds) {
    const existing = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, seed.slug)).limit(1);
    if (existing.length > 0) {
      skipped.push(seed.slug);
      continue;
    }
    const { id } = await createProject(db, projectInputSchema.parse(seed.data), { slug: seed.slug });
    if (seed.publish) await setPublishState(db, id, "published");
    created.push(seed.slug);
  }

  for (const seed of chapterSeeds) {
    const existing = await db.select({ id: chapters.id }).from(chapters).where(eq(chapters.slug, seed.slug)).limit(1);
    if (existing.length > 0) {
      skipped.push(`chapter:${seed.slug}`);
      continue;
    }
    await createChapter(db, chapterInputSchema.parse({ title: seed.title, body: { type: "doc", content: [] } }), { slug: seed.slug });
    created.push(`chapter:${seed.slug}`);
  }

  // First drafts fill only chapters that are still empty (title only), so Ahmed's edits are never overwritten.
  for (const draft of chapterDrafts) {
    const [row] = await db.select().from(chapters).where(eq(chapters.slug, draft.slug)).limit(1);
    const body = row?.body as { content?: unknown[] } | null;
    const empty = row && row.summary === "" && row.yearLabel === "" && !(body?.content?.length);
    if (!empty) continue;
    await db
      .update(chapters)
      .set({
        yearLabel: draft.yearLabel,
        summary: draft.summary,
        body: { type: "doc", content: draft.body.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) },
      })
      .where(eq(chapters.id, row.id));
    created.push(`draft:${draft.slug}`);
  }

  for (const seed of experienceSeeds) {
    const existing = await db
      .select({ id: experienceItems.id })
      .from(experienceItems)
      .where(
        and(
          eq(experienceItems.type, seed.type),
          eq(experienceItems.title, seed.title),
          eq(experienceItems.organization, seed.organization),
        ),
      )
      .limit(1);
    if (existing.length > 0) {
      skipped.push(`experience:${seed.title}`);
      continue;
    }
    await createExperience(db, experienceInputSchema.parse(seed));
    created.push(`experience:${seed.title}`);
  }

  for (const { group, skills: list } of skillSeeds) {
    for (const seed of list) {
      const existing = await db
        .select({ id: skills.id })
        .from(skills)
        .where(and(eq(skills.group, group), eq(skills.name, seed.name)))
        .limit(1);
      if (existing.length > 0) {
        skipped.push(`skill:${seed.name}`);
        continue;
      }
      const slugs = seed.projects ?? [];
      const linked = slugs.length
        ? await db.select({ id: projects.id }).from(projects).where(inArray(projects.slug, slugs))
        : [];
      await saveSkill(db, skillInputSchema.parse({ group, name: seed.name, projectIds: linked.map((p) => p.id) }));
      created.push(`skill:${seed.name}`);
    }
  }

  await db
    .insert(settings)
    .values({ id: 1, data: DEFAULT_SETTINGS as unknown as Record<string, unknown> })
    .onConflictDoNothing({ target: settings.id });

  await db
    .insert(profile)
    .values({ id: 1, ...profileSeed })
    .onConflictDoNothing({ target: profile.id });

  return { created, skipped };
}

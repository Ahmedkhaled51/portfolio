import { asc, eq, inArray, max } from "drizzle-orm";
import type { DB } from "@/db/client";
import { projects, skillEvidence, skills } from "@/db/schema";
import type { SkillInput } from "@/lib/validation/skill";
import { logActivity } from "@/server/activity";
import { reorder } from "@/server/ordering";

export type SkillEvidenceProject = { id: string; slug: string; title: string };
export type SkillWithEvidence = { id: string; name: string; projects: SkillEvidenceProject[] };
export type SkillGroup = { group: string; skills: SkillWithEvidence[] };

/** Groups appear in the order of their first skill; skills keep their saved order. */
export async function listSkills(db: DB): Promise<SkillGroup[]> {
  const rows = await db.select().from(skills).orderBy(asc(skills.order), asc(skills.name));
  const links = rows.length
    ? await db
        .select({ skillId: skillEvidence.skillId, id: projects.id, slug: projects.slug, title: projects.title })
        .from(skillEvidence)
        .innerJoin(projects, eq(projects.id, skillEvidence.projectId))
        .where(
          inArray(
            skillEvidence.skillId,
            rows.map((r) => r.id),
          ),
        )
        .orderBy(asc(projects.order), asc(projects.title))
    : [];
  const groups = new Map<string, SkillWithEvidence[]>();
  for (const row of rows) {
    const list = groups.get(row.group) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      projects: links.filter((l) => l.skillId === row.id).map(({ id, slug, title }) => ({ id, slug, title })),
    });
    groups.set(row.group, list);
  }
  return [...groups].map(([group, list]) => ({ group, skills: list }));
}

/** Creates or updates a skill and replaces its evidence links. */
export async function saveSkill(db: DB, input: SkillInput, id?: string): Promise<{ id: string }> {
  return db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    let skillId = id;
    if (skillId) {
      await t.update(skills).set({ group: input.group, name: input.name }).where(eq(skills.id, skillId));
      await t.delete(skillEvidence).where(eq(skillEvidence.skillId, skillId));
    } else {
      const [{ last }] = await t.select({ last: max(skills.order) }).from(skills);
      const [row] = await t
        .insert(skills)
        .values({ group: input.group, name: input.name, order: (last ?? -1) + 1 })
        .returning({ id: skills.id });
      skillId = row.id;
    }
    if (input.projectIds.length) {
      await t.insert(skillEvidence).values(input.projectIds.map((projectId) => ({ skillId: skillId!, projectId })));
    }
    await logActivity(t, { action: id ? "update" : "create", entity: "skill", entityId: skillId });
    return { id: skillId };
  });
}

export async function deleteSkill(db: DB, id: string): Promise<void> {
  await db.delete(skills).where(eq(skills.id, id));
  await logActivity(db, { action: "delete", entity: "skill", entityId: id });
}

export function reorderSkills(db: DB, ids: string[]): Promise<void> {
  return reorder(db, skills, ids);
}

export async function renameGroup(db: DB, from: string, to: string): Promise<void> {
  await db.update(skills).set({ group: to }).where(eq(skills.group, from));
}

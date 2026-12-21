import { asc, eq, max } from "drizzle-orm";
import type { DB } from "@/db/client";
import { experienceItems } from "@/db/schema";
import { EXPERIENCE_TYPES, type ExperienceInput, type ExperienceType } from "@/lib/validation/experience";
import { logActivity } from "@/server/activity";
import { reorder } from "@/server/ordering";

export type ExperienceItem = typeof experienceItems.$inferSelect;

export async function createExperience(db: DB, input: ExperienceInput): Promise<{ id: string }> {
  const [{ last }] = await db.select({ last: max(experienceItems.order) }).from(experienceItems);
  const [row] = await db
    .insert(experienceItems)
    .values({ ...input, order: (last ?? -1) + 1 })
    .returning({ id: experienceItems.id });
  await logActivity(db, { action: "create", entity: "experience", entityId: row.id });
  return row;
}

export async function updateExperience(db: DB, id: string, input: ExperienceInput): Promise<{ id: string }> {
  const [row] = await db.update(experienceItems).set(input).where(eq(experienceItems.id, id)).returning({ id: experienceItems.id });
  if (!row) throw new Error(`Experience ${id} not found`);
  await logActivity(db, { action: "update", entity: "experience", entityId: id });
  return row;
}

export async function deleteExperience(db: DB, id: string): Promise<void> {
  await db.delete(experienceItems).where(eq(experienceItems.id, id));
  await logActivity(db, { action: "delete", entity: "experience", entityId: id });
}

export function reorderExperience(db: DB, ids: string[]): Promise<void> {
  return reorder(db, experienceItems, ids);
}

/** Every type is present (possibly empty), each list in its saved order. */
export async function listExperience(db: DB): Promise<Record<ExperienceType, ExperienceItem[]>> {
  const rows = await db.select().from(experienceItems).orderBy(asc(experienceItems.order), asc(experienceItems.createdAt));
  const grouped = Object.fromEntries(EXPERIENCE_TYPES.map((t) => [t.value, [] as ExperienceItem[]])) as Record<
    ExperienceType,
    ExperienceItem[]
  >;
  for (const row of rows) grouped[row.type].push(row);
  return grouped;
}

export async function getExperience(db: DB, id: string): Promise<ExperienceItem | null> {
  const [row] = await db.select().from(experienceItems).where(eq(experienceItems.id, id)).limit(1);
  return row ?? null;
}

import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { projects, skills } from "@/db/schema";
import { skillInputSchema } from "@/lib/validation/skill";
import { deleteSkill, listSkills, renameGroup, reorderSkills, saveSkill } from "@/server/skills";
import { deleteProject } from "@/server/projects";
import { createTestDb } from "../helpers/test-db";

describe("skills with evidence", () => {
  let db: DB;
  let fraudx: string;
  beforeEach(async () => {
    db = await createTestDb();
    const [p] = await db
      .insert(projects)
      .values({ slug: "fraudx", title: "FRAUDX", category: "ai_engineering" })
      .returning({ id: projects.id });
    fraudx = p.id;
  });

  const save = (o: Record<string, unknown>, id?: string) => saveSkill(db, skillInputSchema.parse({ projectIds: [], ...o }), id);

  it("groups skills in the order of their first skill and returns evidence titles", async () => {
    await save({ group: "ML / DL", name: "XGBoost", projectIds: [fraudx] });
    await save({ group: "Languages", name: "Python" });
    await save({ group: "ML / DL", name: "LSTM" });
    const groups = await listSkills(db);
    expect(groups.map((g) => g.group)).toEqual(["ML / DL", "Languages"]);
    expect(groups[0].skills.map((s) => s.name)).toEqual(["XGBoost", "LSTM"]);
    expect(groups[0].skills[0].projects).toEqual([{ id: fraudx, slug: "fraudx", title: "FRAUDX" }]);
  });

  it("replaces evidence links when a skill is saved again", async () => {
    const { id } = await save({ group: "ML / DL", name: "XGBoost", projectIds: [fraudx] });
    await save({ group: "ML / DL", name: "XGBoost", projectIds: [] }, id);
    expect((await listSkills(db))[0].skills[0].projects).toEqual([]);
  });

  it("keeps the skill but drops the link when its project is deleted", async () => {
    await save({ group: "ML / DL", name: "XGBoost", projectIds: [fraudx] });
    await deleteProject(db, fraudx);
    const [group] = await listSkills(db);
    expect(group.skills[0].name).toBe("XGBoost");
    expect(group.skills[0].projects).toEqual([]);
  });

  it("renames a whole group and reorders skills", async () => {
    const a = await save({ group: "NLP", name: "RAG" });
    const b = await save({ group: "NLP", name: "FAISS" });
    await renameGroup(db, "NLP", "NLP / LLM");
    await reorderSkills(db, [b.id, a.id]);
    const [group] = await listSkills(db);
    expect(group.group).toBe("NLP / LLM");
    expect(group.skills.map((s) => s.name)).toEqual(["FAISS", "RAG"]);
  });

  it("deletes a skill", async () => {
    const { id } = await save({ group: "Tools", name: "Docker" });
    await deleteSkill(db, id);
    expect(await db.select().from(skills)).toEqual([]);
  });
});

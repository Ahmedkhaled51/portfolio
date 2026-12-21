import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { activityLog, media, projects } from "@/db/schema";
import { projectInputSchema, type ProjectInput } from "@/lib/validation/project";
import {
  createProject,
  deleteProject,
  getPublishedProjectBySlug,
  listProjectsAdmin,
  listPublishedProjects,
  setPublishState,
  updateProject,
} from "@/server/projects";

async function addImage(db: DB, name: string) {
  const [row] = await db
    .insert(media)
    .values({ cloudinaryPublicId: name, url: `https://res.cloudinary.com/demo/image/upload/${name}.png`, format: "png", bytes: 1000, width: 800, height: 600, alt: `Alt ${name}` })
    .returning({ id: media.id });
  return row.id;
}
import { createTestDb } from "../helpers/test-db";

function input(overrides: Partial<ProjectInput> = {}): ProjectInput {
  return projectInputSchema.parse({
    title: "Mini-RAG",
    category: "ai_engineering",
    status: "in_progress",
    summary: "A RAG backend.",
    technologies: ["Python", "FastAPI"],
    metrics: [],
    ...overrides,
  });
}

describe("projects data layer", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("gives a second project with the same title a -2 slug instead of failing", async () => {
    const a = await createProject(db, input());
    const b = await createProject(db, input());
    expect(a.slug).toBe("mini-rag");
    expect(b.slug).toBe("mini-rag-2");
  });

  it("keeps drafts out of every public query", async () => {
    const { id } = await createProject(db, input({ title: "Secret Draft" }));
    expect(await listPublishedProjects(db)).toEqual([]);
    expect(await getPublishedProjectBySlug(db, "secret-draft")).toBeNull();
    expect((await listProjectsAdmin(db)).map((p) => p.id)).toEqual([id]);
  });

  it("hides a published project whose publish date is in the future", async () => {
    const { id } = await createProject(db, input({ title: "Future" }));
    await setPublishState(db, id, "published");
    await db
      .update(projects)
      .set({ publishedAt: new Date(Date.now() + 86_400_000) })
      .where(eq(projects.id, id));
    expect(await getPublishedProjectBySlug(db, "future")).toBeNull();
  });

  it("returns metrics in their saved order", async () => {
    const { id, slug } = await createProject(
      db,
      input({
        title: "FRAUDX",
        metrics: [
          { label: "Recall", value: "0.81", context: "XGBoost · real test set" },
          { label: "F1", value: "0.86", context: "XGBoost · real test set" },
        ],
      }),
    );
    await setPublishState(db, id, "published");
    const detail = await getPublishedProjectBySlug(db, slug);
    expect(detail?.metrics.map((m) => m.label)).toEqual(["Recall", "F1"]);
  });

  it("rejects a javascript: URL as the GitHub link", () => {
    const result = projectInputSchema.safeParse({ ...input(), githubUrl: "javascript:alert(1)" });
    expect(result.success).toBe(false);
  });

  it("filters public projects by category", async () => {
    const ai = await createProject(db, input({ title: "AI One" }));
    const data = await createProject(db, input({ title: "Data One", category: "data_analytics" }));
    await setPublishState(db, ai.id, "published");
    await setPublishState(db, data.id, "published");
    const list = await listPublishedProjects(db, { category: "data_analytics" });
    expect(list.map((p) => p.title)).toEqual(["Data One"]);
  });

  it("lists featured projects first", async () => {
    const plain = await createProject(db, input({ title: "Plain", order: 0 }));
    const star = await createProject(db, input({ title: "Star", featured: true, order: 5 }));
    await setPublishState(db, plain.id, "published");
    await setPublishState(db, star.id, "published");
    expect((await listPublishedProjects(db)).map((p) => p.title)).toEqual(["Star", "Plain"]);
  });

  it("keeps the first publish date when re-publishing, replaces metrics on update, and logs activity", async () => {
    const { id } = await createProject(db, input({ metrics: [{ label: "A", value: "1", context: "" }] }));
    await setPublishState(db, id, "published");
    const [first] = await db.select().from(projects).where(eq(projects.id, id));
    await setPublishState(db, id, "draft");
    await setPublishState(db, id, "published");
    const [again] = await db.select().from(projects).where(eq(projects.id, id));
    expect(again.publishedAt?.getTime()).toBe(first.publishedAt?.getTime());

    await updateProject(db, id, input({ metrics: [{ label: "B", value: "2", context: "" }] }));
    const detail = await getPublishedProjectBySlug(db, "mini-rag");
    expect(detail?.metrics.map((m) => m.label)).toEqual(["B"]);

    const actions = (await db.select().from(activityLog)).map((a) => a.action);
    expect(actions).toEqual(["create", "publish", "unpublish", "publish", "update"]);
  });

  it("deletes a project and its metrics", async () => {
    const { id } = await createProject(db, input({ metrics: [{ label: "A", value: "1", context: "" }] }));
    await deleteProject(db, id);
    expect(await listProjectsAdmin(db)).toEqual([]);
  });

  it("round-trips cover, architecture image and an ordered, captioned gallery", async () => {
    const [cover, arch, g1, g2] = await Promise.all(["cover", "arch", "g1", "g2"].map((n) => addImage(db, n)));
    const { id, slug } = await createProject(db, input({ coverId: cover }));
    await updateProject(
      db,
      id,
      input({
        coverId: cover,
        architectureImageId: arch,
        gallery: [
          { mediaId: g2, caption: "Second first" },
          { mediaId: g1, caption: "" },
        ],
      }),
    );
    await setPublishState(db, id, "published");
    const detail = await getPublishedProjectBySlug(db, slug);
    expect(detail?.coverUrl).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1200/cover.png");
    expect(detail?.architectureImageUrl).toContain("/arch.png");
    expect(detail?.gallery.map((g) => [g.alt, g.caption])).toEqual([
      ["Alt g2", "Second first"],
      ["Alt g1", ""],
    ]);
    expect((await listPublishedProjects(db))[0].coverUrl).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800/cover.png");
  });
});

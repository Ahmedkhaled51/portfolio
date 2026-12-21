import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { projects } from "@/db/schema";
import type { DB } from "@/db/client";
import { createTestDb } from "../helpers/test-db";

const baseProject = {
  slug: "fraudx",
  title: "FRAUDX",
  category: "ai_engineering" as const,
  status: "completed" as const,
  summary: "Fraud detection",
  publishState: "draft" as const,
};

describe("content schema", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("stores and reads back a draft project with its enum values", async () => {
    await db.insert(projects).values(baseProject);
    const [row] = await db.select().from(projects).where(eq(projects.slug, "fraudx"));
    expect(row.category).toBe("ai_engineering");
    expect(row.publishState).toBe("draft");
    expect(row.featured).toBe(false);
    expect(row.technologies).toEqual([]);
  });

  it("rejects a second project with the same slug", async () => {
    await db.insert(projects).values(baseProject);
    await expect(db.insert(projects).values({ ...baseProject, title: "Other" })).rejects.toThrow();
  });
});

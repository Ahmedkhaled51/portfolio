import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { chapters, messages, posts, projects } from "@/db/schema";
import { getRecentActivity, logActivity } from "@/server/activity";
import { getOverviewCounts } from "@/server/overview";
import { createTestDb } from "../helpers/test-db";

function project(slug: string, publishState: "draft" | "published") {
  return { slug, title: slug, category: "ai_engineering" as const, publishState };
}

describe("admin overview", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("counts projects by state, posts, chapters and unread messages", async () => {
    await db.insert(projects).values([project("a", "published"), project("b", "published"), project("c", "draft")]);
    await db.insert(posts).values([
      { slug: "p1", title: "P1" },
      { slug: "p2", title: "P2" },
    ]);
    await db.insert(chapters).values({ slug: "ch1", title: "Chapter 1" });
    await db.insert(messages).values([
      { name: "A", email: "a@x.test", body: "hi", read: true },
      { name: "B", email: "b@x.test", body: "hello", read: false },
    ]);

    expect(await getOverviewCounts(db)).toEqual({
      projects: { total: 3, published: 2, draft: 1 },
      posts: 2,
      chapters: 1,
      unreadMessages: 1,
    });
  });

  it("returns zero counts on an empty database", async () => {
    expect(await getOverviewCounts(db)).toEqual({
      projects: { total: 0, published: 0, draft: 0 },
      posts: 0,
      chapters: 0,
      unreadMessages: 0,
    });
  });

  it("returns the most recent activity first, limited", async () => {
    await logActivity(db, { action: "create", entity: "project", entityId: "1" });
    await new Promise((r) => setTimeout(r, 5));
    await logActivity(db, { action: "update", entity: "project", entityId: "2" });
    await new Promise((r) => setTimeout(r, 5));
    await logActivity(db, { action: "publish", entity: "project", entityId: "3" });

    const recent = await getRecentActivity(db, 2);
    expect(recent.map((r) => r.entityId)).toEqual(["3", "2"]);
    expect(recent[0].action).toBe("publish");
    expect(recent[0].at).toBeInstanceOf(Date);
  });
});

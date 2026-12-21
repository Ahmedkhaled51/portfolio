import { count, eq, sql } from "drizzle-orm";
import type { DB } from "@/db/client";
import { chapters, messages, posts, projects } from "@/db/schema";

export type OverviewCounts = {
  projects: { total: number; published: number; draft: number };
  posts: number;
  chapters: number;
  unreadMessages: number;
};

export async function getOverviewCounts(db: DB): Promise<OverviewCounts> {
  const [projectRows, [postRow], [chapterRow], [unreadRow]] = await Promise.all([
    db
      .select({
        total: count(),
        published: sql<number>`count(*) filter (where ${projects.publishState} = 'published')`.mapWith(Number),
      })
      .from(projects),
    db.select({ n: count() }).from(posts),
    db.select({ n: count() }).from(chapters),
    db.select({ n: count() }).from(messages).where(eq(messages.read, false)),
  ]);
  const { total, published } = projectRows[0];
  return {
    projects: { total, published, draft: total - published },
    posts: postRow.n,
    chapters: chapterRow.n,
    unreadMessages: unreadRow.n,
  };
}

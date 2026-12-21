import { desc } from "drizzle-orm";
import type { DB } from "@/db/client";
import { activityLog } from "@/db/schema";

export type ActivityAction = "create" | "update" | "delete" | "publish" | "unpublish";

export type ActivityRow = {
  id: string;
  action: ActivityAction;
  entity: string;
  entityId: string;
  at: Date;
};

export async function logActivity(
  db: DB,
  entry: { action: ActivityAction; entity: string; entityId: string },
): Promise<void> {
  await db.insert(activityLog).values(entry);
}

export async function getRecentActivity(db: DB, limit: number): Promise<ActivityRow[]> {
  return db.select().from(activityLog).orderBy(desc(activityLog.at)).limit(limit);
}

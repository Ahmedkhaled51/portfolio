import { count, desc, eq } from "drizzle-orm";
import type { DB } from "@/db/client";
import { messages } from "@/db/schema";
import { logActivity } from "@/server/activity";

export type Message = typeof messages.$inferSelect;

/** Contact submissions, newest first. (Inserting is the Plan 3 contact form.) */
export async function listMessages(db: DB, { filter }: { filter: "all" | "unread" }): Promise<Message[]> {
  return db
    .select()
    .from(messages)
    .where(filter === "unread" ? eq(messages.read, false) : undefined)
    .orderBy(desc(messages.createdAt));
}

export async function setMessageRead(db: DB, id: string, read: boolean): Promise<void> {
  await db.update(messages).set({ read }).where(eq(messages.id, id));
}

export async function deleteMessage(db: DB, id: string): Promise<void> {
  await db.delete(messages).where(eq(messages.id, id));
  await logActivity(db, { action: "delete", entity: "message", entityId: id });
}

export async function countUnread(db: DB): Promise<number> {
  const [row] = await db.select({ n: count() }).from(messages).where(eq(messages.read, false));
  return row.n;
}

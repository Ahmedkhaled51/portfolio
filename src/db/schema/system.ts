import { boolean, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const activityAction = pgEnum("activity_action", ["create", "update", "delete", "publish", "unpublish"]);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  body: text("body").notNull(),
  ipHash: text("ip_hash"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityLog = pgTable("activity_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  action: activityAction("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

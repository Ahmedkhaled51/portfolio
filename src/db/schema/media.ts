import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const media = pgTable("media", {
  id: uuid("id").primaryKey().defaultRandom(),
  cloudinaryPublicId: text("cloudinary_public_id").notNull().unique(),
  url: text("url").notNull(),
  width: integer("width"),
  height: integer("height"),
  format: text("format").notNull(),
  bytes: integer("bytes").notNull(),
  alt: text("alt").notNull(),
  tags: text("tags").array().notNull().default([]),
  folder: text("folder"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

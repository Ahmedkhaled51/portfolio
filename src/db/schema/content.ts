import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { media } from "./media";

export const publishState = pgEnum("publish_state", ["draft", "published"]);
export const projectCategory = pgEnum("project_category", ["ai_engineering", "data_analytics"]);
export const projectStatus = pgEnum("project_status", ["completed", "in_progress", "archived"]);
export const postCategory = pgEnum("post_category", [
  "learning_notes",
  "technical",
  "experiment",
  "reflection",
  "milestone",
  "challenge",
  "lesson",
  "ideas",
]);
export const experienceType = pgEnum("experience_type", [
  "education",
  "work",
  "internship",
  "training",
  "certification",
  "achievement",
  "volunteering",
]);
export const extraKind = pgEnum("extra_kind", ["secret_journal", "watchlist", "learning", "snippet", "photo"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** Singleton row (id = 1). */
export const profile = pgTable("profile", {
  id: integer("id").primaryKey().default(1),
  name: text("name").notNull().default(""),
  headline: text("headline").notNull().default(""),
  about: text("about").notNull().default(""),
  careerGoals: text("career_goals").notNull().default(""),
  available: boolean("available").notNull().default(true),
  availabilityText: text("availability_text").notNull().default(""),
  preferredRoles: text("preferred_roles").array().notNull().default([]),
  contactEmail: text("contact_email").notNull().default(""),
  socialLinks: jsonb("social_links").$type<{ label: string; url: string }[]>().notNull().default([]),
  cvMediaId: uuid("cv_media_id").references(() => media.id, { onDelete: "set null" }),
  ...timestamps,
});

/** Singleton row (id = 1); sections stored as JSON. */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  ...timestamps,
});

export const chapters = pgTable("chapters", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  order: integer("order").notNull().default(0),
  yearLabel: text("year_label").notNull().default(""),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  body: jsonb("body").$type<unknown>(),
  illustrationId: uuid("illustration_id").references(() => media.id, { onDelete: "set null" }),
  lanternX: real("lantern_x"),
  lanternY: real("lantern_y"),
  publishState: publishState("publish_state").notNull().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  ...timestamps,
});

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  category: projectCategory("category").notNull(),
  featured: boolean("featured").notNull().default(false),
  status: projectStatus("status").notNull().default("completed"),
  year: text("year"),
  role: text("role"),
  teamSize: integer("team_size"),
  summary: text("summary").notNull().default(""),
  problem: text("problem").notNull().default(""),
  motivation: text("motivation").notNull().default(""),
  solution: text("solution").notNull().default(""),
  architecture: text("architecture").notNull().default(""),
  architectureImageId: uuid("architecture_image_id").references(() => media.id, { onDelete: "set null" }),
  technologies: text("technologies").array().notNull().default([]),
  contribution: text("contribution").notNull().default(""),
  results: text("results").notNull().default(""),
  lesson: text("lesson"),
  githubUrl: text("github_url"),
  demoUrl: text("demo_url"),
  coverId: uuid("cover_id").references(() => media.id, { onDelete: "set null" }),
  order: integer("order").notNull().default(0),
  publishState: publishState("publish_state").notNull().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  ...timestamps,
});

export const projectMetrics = pgTable("project_metrics", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  value: text("value").notNull(),
  context: text("context").notNull().default(""),
  order: integer("order").notNull().default(0),
});

export const projectMedia = pgTable(
  "project_media",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "restrict" }),
    order: integer("order").notNull().default(0),
    caption: text("caption"),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.mediaId] })],
);

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  body: jsonb("body").$type<unknown>(),
  coverId: uuid("cover_id").references(() => media.id, { onDelete: "set null" }),
  category: postCategory("category").notNull().default("learning_notes"),
  tags: text("tags").array().notNull().default([]),
  publishState: publishState("publish_state").notNull().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  readingMinutes: integer("reading_minutes").notNull().default(1),
  ...timestamps,
});

export const experienceItems = pgTable("experience_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: experienceType("type").notNull(),
  title: text("title").notNull(),
  organization: text("organization").notNull().default(""),
  location: text("location"),
  startDate: date("start_date"),
  endDate: date("end_date"),
  description: text("description").notNull().default(""),
  credentialUrl: text("credential_url"),
  mediaId: uuid("media_id").references(() => media.id, { onDelete: "set null" }),
  order: integer("order").notNull().default(0),
  ...timestamps,
});

export const skills = pgTable("skills", {
  id: uuid("id").primaryKey().defaultRandom(),
  group: text("group").notNull(),
  name: text("name").notNull(),
  order: integer("order").notNull().default(0),
});

export const skillEvidence = pgTable(
  "skill_evidence",
  {
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.skillId, t.projectId] })],
);

export const extras = pgTable("extras", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: extraKind("kind").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  order: integer("order").notNull().default(0),
  ...timestamps,
});

import { z } from "zod";

const longText = z.string().trim().max(5000).default("");

/** Empty string → null; otherwise an https URL. */
const httpsUrl = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.url({ protocol: /^https$/, error: "Use a full https:// link" }).nullable(),
);

export const metricSchema = z.object({
  label: z.string().trim().min(1).max(40),
  value: z.string().trim().min(1).max(40),
  context: z.string().trim().max(200).default(""),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  category: z.enum(["ai_engineering", "data_analytics"]),
  status: z.enum(["completed", "in_progress", "archived"]).default("completed"),
  featured: z.boolean().default(false),
  year: z.string().trim().max(20).nullable().optional(),
  role: z.string().trim().max(120).nullable().optional(),
  teamSize: z.number().int().min(1).max(50).nullable().optional(),
  summary: z.string().trim().max(280).default(""),
  problem: longText,
  motivation: longText,
  solution: longText,
  architecture: longText,
  contribution: longText,
  results: longText,
  lesson: z.string().trim().max(1000).nullable().optional(),
  technologies: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  githubUrl: httpsUrl.optional(),
  demoUrl: httpsUrl.optional(),
  metrics: z.array(metricSchema).max(12).default([]),
  coverId: z.uuid().nullable().default(null),
  architectureImageId: z.uuid().nullable().default(null),
  gallery: z
    .array(z.object({ mediaId: z.uuid(), caption: z.string().trim().max(200).default("") }))
    .max(20)
    .default([]),
  order: z.number().int().min(0).default(0),
});

/** Validated project data (defaults applied). */
export type ProjectInput = z.output<typeof projectInputSchema>;
/** What a form may send before defaults are applied. */
export type ProjectFormValues = z.input<typeof projectInputSchema>;
export type Metric = z.output<typeof metricSchema>;

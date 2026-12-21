import { z } from "zod";
import { richTextDocSchema } from "@/lib/rich-text/sanitize";

export const POST_CATEGORIES = [
  { value: "learning_notes", label: "Learning notes" },
  { value: "technical", label: "Technical" },
  { value: "experiment", label: "Experiment" },
  { value: "reflection", label: "Reflection" },
  { value: "milestone", label: "Milestone" },
  { value: "challenge", label: "Challenge" },
  { value: "lesson", label: "Lesson" },
  { value: "ideas", label: "Ideas" },
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number]["value"];

export const postInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  excerpt: z.string().trim().max(300).default(""),
  body: richTextDocSchema,
  coverId: z.uuid().nullable().default(null),
  category: z.enum(POST_CATEGORIES.map((c) => c.value) as [PostCategory, ...PostCategory[]]),
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(30))
    .max(15)
    .default([])
    .transform((tags) => [...new Set(tags)]),
});

export type PostInput = z.output<typeof postInputSchema>;

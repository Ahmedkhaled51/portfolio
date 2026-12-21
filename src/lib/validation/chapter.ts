import { z } from "zod";
import { richTextDocSchema } from "@/lib/rich-text/sanitize";

const coordinate = z.number().min(0, "Must be between 0 and 1").max(1, "Must be between 0 and 1").nullable().default(null);

export const chapterInputSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(120),
    yearLabel: z.string().trim().max(20).default(""),
    summary: z.string().trim().max(400).default(""),
    body: richTextDocSchema,
    illustrationId: z.uuid().nullable().default(null),
    lanternX: coordinate,
    lanternY: coordinate,
  })
  .refine((c) => (c.lanternX === null) === (c.lanternY === null), {
    message: "Set both lantern coordinates, or neither",
    path: ["lanternY"],
  });

export type ChapterInput = z.output<typeof chapterInputSchema>;

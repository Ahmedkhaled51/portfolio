import { z } from "zod";

export const mediaMetaSchema = z.object({
  alt: z.string().trim().min(1, "Describe the image (alt text is required)").max(200),
  tags: z
    .array(z.string().trim().toLowerCase().min(1).max(30))
    .max(15)
    .default([])
    .transform((tags) => [...new Set(tags)]),
  folder: z
    .string()
    .trim()
    .max(40)
    .nullable()
    .default(null)
    .transform((f) => (f ? f : null)),
});

export type MediaMeta = z.output<typeof mediaMetaSchema>;
export type MediaMetaInput = z.input<typeof mediaMetaSchema>;

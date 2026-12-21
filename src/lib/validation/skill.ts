import { z } from "zod";

/** No levels, percentages or bars: a skill is proven by the projects linked to it (brand profile §5). */
export const skillInputSchema = z.object({
  group: z.string().trim().min(1, "Group is required").max(40),
  name: z.string().trim().min(1, "Name is required").max(40),
  projectIds: z
    .array(z.uuid())
    .max(20)
    .default([])
    .transform((ids) => [...new Set(ids)]),
});

export type SkillInput = z.output<typeof skillInputSchema>;

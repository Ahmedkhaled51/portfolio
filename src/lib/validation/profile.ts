import { z } from "zod";

export const profileInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  headline: z.string().trim().min(1, "Headline is required").max(80),
  about: z.string().trim().max(5000).default(""),
  careerGoals: z.string().trim().max(1000).default(""),
  available: z.boolean().default(true),
  availabilityText: z.string().trim().max(120).default(""),
  preferredRoles: z.array(z.string().trim().min(1).max(60)).max(8, "Up to 8 roles").default([]),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid email, or leave it empty")]).default(""),
  socialLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1, "Label is required").max(30),
        url: z.url({ protocol: /^https$/, error: "Use a full https:// link" }),
      }),
    )
    .max(8, "Up to 8 links")
    .default([]),
  cvMediaId: z.uuid().nullable().default(null),
});

export type ProfileInput = z.output<typeof profileInputSchema>;

import { z } from "zod";

export const EXPERIENCE_TYPES = [
  { value: "education", label: "Education" },
  { value: "work", label: "Work" },
  { value: "internship", label: "Internships" },
  { value: "training", label: "Training" },
  { value: "certification", label: "Certifications" },
  { value: "achievement", label: "Achievements" },
  { value: "volunteering", label: "Volunteering" },
] as const;
export type ExperienceType = (typeof EXPERIENCE_TYPES)[number]["value"];

/** "2024-07" or "2024-07-15" → "YYYY-MM-DD" (month precision stores the 1st); "" → null. */
const monthOrDate = z
  .string()
  .trim()
  .regex(/^(\d{4}-\d{2}(-\d{2})?)?$/, "Use YYYY-MM or YYYY-MM-DD")
  .nullish()
  .transform((v) => (!v ? null : v.length === 7 ? `${v}-01` : v));

const optionalHttps = z
  .string()
  .trim()
  .nullish()
  .transform((v) => v || null)
  .pipe(z.url({ protocol: /^https$/, error: "Use a full https:// link" }).nullable());

export const experienceInputSchema = z
  .object({
    type: z.enum(EXPERIENCE_TYPES.map((t) => t.value) as [ExperienceType, ...ExperienceType[]]),
    title: z.string().trim().min(1, "Title is required").max(120),
    organization: z.string().trim().max(120).default(""),
    location: z
      .string()
      .trim()
      .max(80)
      .nullish()
      .transform((v) => v || null),
    startDate: monthOrDate,
    endDate: monthOrDate,
    description: z.string().trim().max(1500).default(""),
    credentialUrl: optionalHttps,
    mediaId: z.uuid().nullish().transform((v) => v ?? null),
  })
  .refine((e) => !e.startDate || !e.endDate || e.endDate >= e.startDate, {
    message: "End date is before the start date",
    path: ["endDate"],
  });

export type ExperienceInput = z.output<typeof experienceInputSchema>;

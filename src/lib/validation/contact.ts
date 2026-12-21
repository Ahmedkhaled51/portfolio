import { z } from "zod";

export const contactInputSchema = z.object({
  name: z.string().trim().min(1, "Please tell me your name").max(80),
  email: z.email("Please enter a valid email"),
  message: z.string().trim().min(10, "A few more words, please (10 characters at least)").max(4000),
  /** Honeypot: hidden from people, filled by bots. */
  website: z.string().max(200).default(""),
});

export type ContactInput = z.output<typeof contactInputSchema>;

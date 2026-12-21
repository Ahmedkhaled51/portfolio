import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || undefined);

export const extraPayloadSchemas = {
  /** Secret Journal: playful scrapbook entries (stickers, favourite things). */
  secret_journal: z.object({
    title: z.string().trim().min(1, "Title is required").max(80),
    body: z.string().trim().max(1000).default(""),
    sticker: optionalText(8),
    mediaId: z.uuid().optional(),
  }),
  /** Series and films to watch. */
  watchlist: z.object({
    title: z.string().trim().min(1, "Title is required").max(120),
    format: z.enum(["series", "film"]),
    note: optionalText(200),
    watched: z.boolean().default(false),
  }),
  /** What he's learning right now. */
  learning: z.object({
    topic: z.string().trim().min(1, "Topic is required").max(80),
    note: optionalText(300),
    url: z
      .string()
      .trim()
      .optional()
      .transform((v) => v || undefined)
      .pipe(z.url({ protocol: /^https$/, error: "Use a full https:// link" }).optional()),
  }),
  /** The one-loop star code (only one snippet exists). */
  snippet: z.object({
    title: z.string().trim().min(1, "Title is required").max(80),
    language: z.enum(["cpp", "python", "text"]),
    code: z.string().min(1, "Paste the code").max(4000),
  }),
  /** Photos Ahmed took (he likes being behind the camera, not in front of it). */
  photo: z.object({
    mediaId: z.uuid("Choose a photo"),
    caption: optionalText(140),
    place: optionalText(60),
  }),
} as const;

export type ExtraKind = keyof typeof extraPayloadSchemas;
export type ExtraPayload<K extends ExtraKind> = z.output<(typeof extraPayloadSchemas)[K]>;
export const EXTRA_KINDS = Object.keys(extraPayloadSchemas) as ExtraKind[];

export function parseExtraPayload<K extends ExtraKind>(kind: K, payload: unknown) {
  return extraPayloadSchemas[kind].safeParse(payload) as z.ZodSafeParseResult<ExtraPayload<K>>;
}

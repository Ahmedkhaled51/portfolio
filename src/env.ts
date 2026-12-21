import { z } from "zod";

const envSchema = z.object({
  /** `postgres://…` (Neon, production) or `pglite://<dir>` (local dev / e2e). */
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_TEST: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  ADMIN_EMAIL: z.email(),
  ADMIN_NAME: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

/** Validates raw environment values; throws an Error naming every invalid key. */
export function parseEnv(raw: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const keys = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid environment variables: ${keys}`);
  }
  return result.data;
}

let cached: Env | undefined;

/** Parsed environment, validated on first access (not at import time). */
export const env = new Proxy({} as Env, {
  get(_target, key: string) {
    cached ??= parseEnv(process.env);
    return cached[key as keyof Env];
  },
});

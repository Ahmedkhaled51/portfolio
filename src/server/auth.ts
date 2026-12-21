import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import type { DB } from "@/db/client";
import { getDb } from "@/db/client";
import * as schema from "@/db/schema";
import { env } from "@/env";

/** Sign-in and 2FA attempts allowed per client per minute (spec §13). */
export const AUTH_ATTEMPTS_PER_MINUTE = 10;

/**
 * Shared options. `allowSignUp` is true ONLY for the trusted CLI scripts that
 * create the single admin account (seed-admin, e2e-prepare); the app itself
 * always runs with sign-up disabled.
 */
export function authOptions(
  db: DB,
  { allowSignUp = false, nextJs }: { allowSignUp?: boolean; nextJs?: boolean } = {},
) {
  const withNextCookies = nextJs ?? !allowSignUp;
  return {
    appName: "Ahmed Khaled Portfolio",
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, disableSignUp: !allowSignUp, minPasswordLength: 12 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: AUTH_ATTEMPTS_PER_MINUTE },
        "/two-factor/verify-totp": { window: 60, max: AUTH_ATTEMPTS_PER_MINUTE },
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ["x-forwarded-for", "x-real-ip"] } },
    plugins: withNextCookies
      ? [twoFactor({ issuer: "Ahmed Khaled Portfolio" }), nextCookies()]
      : [twoFactor({ issuer: "Ahmed Khaled Portfolio" })],
  } satisfies BetterAuthOptions;
}

const globalForAuth = globalThis as unknown as { __auth?: ReturnType<typeof createAuth> };

function createAuth() {
  return betterAuth(authOptions(getDb()));
}

/** The app's Better Auth instance (sign-up disabled). Created on first use. */
export const auth = new Proxy({} as ReturnType<typeof createAuth>, {
  get(_target, key) {
    globalForAuth.__auth ??= createAuth();
    return Reflect.get(globalForAuth.__auth, key);
  },
});

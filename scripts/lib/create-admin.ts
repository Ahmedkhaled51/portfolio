import { betterAuth } from "better-auth";
import { TOTP } from "otpauth";
import { and, eq } from "drizzle-orm";
import type { DB } from "@/db/client";
import { account, session, user } from "@/db/schema";
import { authOptions } from "@/server/auth";

type NewAdmin = { email: string; name: string; password: string };

/** A sign-up-enabled auth instance, used ONLY by trusted CLI scripts. */
function scriptAuth(db: DB) {
  return betterAuth(authOptions(db, { allowSignUp: true }));
}

/** Creates the single admin user (email + password). 2FA is set up later in /admin/security. */
export async function createAdminUser(db: DB, admin: NewAdmin): Promise<void> {
  await scriptAuth(db).api.signUpEmail({ body: admin });
}

/**
 * Sets a new password for the admin (hashed exactly as sign-up does) and signs out every session.
 * 2FA, if set up, stays on.
 */
export async function resetAdminPassword(db: DB, email: string, password: string): Promise<void> {
  const [admin] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!admin) throw new Error(`No admin account with the email ${email}.`);
  const ctx = await scriptAuth(db).$context;
  const hash = await ctx.password.hash(password);
  await db
    .update(account)
    .set({ password: hash, updatedAt: new Date() })
    .where(and(eq(account.userId, admin.id), eq(account.providerId, "credential")));
  await db.delete(session).where(eq(session.userId, admin.id));
}

/** Test-only: creates the admin AND enables 2FA, returning the TOTP secret. */
export async function createAdminWithTwoFactor(db: DB, admin: NewAdmin): Promise<{ totpSecret: string }> {
  const auth = scriptAuth(db);
  await auth.api.signUpEmail({ body: admin });
  const res = await auth.api.signInEmail({
    body: { email: admin.email, password: admin.password },
    asResponse: true,
  });
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const headers = new Headers({ cookie });
  const enabled = await auth.api.enableTwoFactor({ body: { password: admin.password }, headers });
  if (!("totpURI" in enabled)) throw new Error("Expected TOTP setup data");
  const totpSecret = new URL(enabled.totpURI).searchParams.get("secret");
  if (!totpSecret) throw new Error("No TOTP secret in totpURI");
  await auth.api.verifyTOTP({ body: { code: new TOTP({ secret: totpSecret }).generate() }, headers });
  return { totpSecret };
}

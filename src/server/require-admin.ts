import { headers } from "next/headers";
import { env } from "@/env";
import { auth } from "@/server/auth";

export class UnauthorizedError extends Error {
  constructor(message = "UNAUTHORIZED") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/** The admin is signed in but has not enabled 2FA yet. */
export class TwoFactorRequiredError extends UnauthorizedError {
  constructor() {
    super("TWO_FACTOR_REQUIRED");
    this.name = "TwoFactorRequiredError";
  }
}

export type AdminIdentity = { userId: string; email: string };

type SessionUser = { id: string; email: string; twoFactorEnabled?: boolean | null };

async function readSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return (session?.user as SessionUser | undefined) ?? null;
}

/** The signed-in admin (2FA not checked), or null. */
export async function getAdminSession(): Promise<(AdminIdentity & { twoFactorEnabled: boolean }) | null> {
  const user = await readSessionUser();
  if (!user || user.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) return null;
  return { userId: user.id, email: user.email, twoFactorEnabled: user.twoFactorEnabled === true };
}

/**
 * Server-side authorization for every admin page and Server Action.
 * Requires the single admin account AND enabled 2FA, except for the 2FA setup
 * flow, which passes `allowWithout2FA`.
 */
export async function requireAdmin(opts: { allowWithout2FA?: boolean } = {}): Promise<AdminIdentity> {
  const admin = await getAdminSession();
  if (!admin) throw new UnauthorizedError();
  if (!admin.twoFactorEnabled && !opts.allowWithout2FA) throw new TwoFactorRequiredError();
  return { userId: admin.userId, email: admin.email };
}

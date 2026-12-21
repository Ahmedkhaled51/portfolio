import { betterAuth } from "better-auth";
import { describe, expect, it } from "vitest";

process.env.DATABASE_URL = "pglite://memory";
process.env.BETTER_AUTH_SECRET = "s".repeat(32);
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.ADMIN_EMAIL = "admin@example.test";
process.env.ADMIN_NAME = "Admin";

const { createTestDb } = await import("../helpers/test-db");
const { createAdminUser, resetAdminPassword } = await import("../../scripts/lib/create-admin");
const { authOptions } = await import("@/server/auth");
const { session } = await import("@/db/schema");

const EMAIL = "admin@example.test";

async function canSignIn(db: Awaited<ReturnType<typeof createTestDb>>, password: string) {
  const res = await betterAuth(authOptions(db)).api.signInEmail({ body: { email: EMAIL, password }, asResponse: true });
  return res.status === 200;
}

describe("resetAdminPassword", () => {
  it("replaces the admin's password and signs out every session", async () => {
    const db = await createTestDb();
    await createAdminUser(db, { email: EMAIL, name: "Admin", password: "old-password-123" });
    expect(await canSignIn(db, "old-password-123")).toBe(true);

    await resetAdminPassword(db, EMAIL, "brand-new-password-456");

    expect(await db.select().from(session)).toHaveLength(0);
    expect(await canSignIn(db, "old-password-123")).toBe(false);
    expect(await canSignIn(db, "brand-new-password-456")).toBe(true);
  });

  it("refuses when there is no admin with that email", async () => {
    const db = await createTestDb();
    await expect(resetAdminPassword(db, "nobody@example.test", "brand-new-password-456")).rejects.toThrow(/No admin/);
  });
});

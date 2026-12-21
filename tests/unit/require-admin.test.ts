import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.fn();
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/server/auth", () => ({ auth: { api: { getSession } } }));

process.env.DATABASE_URL = "pglite://memory";
process.env.BETTER_AUTH_SECRET = "s".repeat(32);
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.ADMIN_EMAIL = "admin@example.test";
process.env.ADMIN_NAME = "Admin";

const { requireAdmin, UnauthorizedError, TwoFactorRequiredError } = await import("@/server/require-admin");

function sessionFor(email: string, twoFactorEnabled: boolean) {
  return { user: { id: "u1", email, twoFactorEnabled }, session: { id: "s1" } };
}

describe("requireAdmin", () => {
  beforeEach(() => getSession.mockReset());

  it("throws UnauthorizedError when there is no session", async () => {
    getSession.mockResolvedValue(null);
    await expect(requireAdmin()).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("throws UnauthorizedError when the session belongs to another email", async () => {
    getSession.mockResolvedValue(sessionFor("someone@else.test", true));
    await expect(requireAdmin()).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("throws TwoFactorRequiredError when the admin has not enabled 2FA", async () => {
    getSession.mockResolvedValue(sessionFor("admin@example.test", false));
    const error = await requireAdmin().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TwoFactorRequiredError);
    expect(error).toBeInstanceOf(UnauthorizedError);
  });

  it("returns the admin identity when 2FA is enabled", async () => {
    getSession.mockResolvedValue(sessionFor("admin@example.test", true));
    await expect(requireAdmin()).resolves.toEqual({ userId: "u1", email: "admin@example.test" });
  });

  it("allows the 2FA setup flow without 2FA when explicitly asked", async () => {
    getSession.mockResolvedValue(sessionFor("admin@example.test", false));
    await expect(requireAdmin({ allowWithout2FA: true })).resolves.toEqual({
      userId: "u1",
      email: "admin@example.test",
    });
  });
});

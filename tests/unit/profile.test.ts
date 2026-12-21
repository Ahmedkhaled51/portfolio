import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import { media, profile } from "@/db/schema";
import { profileInputSchema } from "@/lib/validation/profile";
import { createTestDb } from "../helpers/test-db";

let testDb: DB;
const requireAdmin = vi.fn();

vi.mock("@/db/client", () => ({ getDb: () => testDb }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/server/require-admin", async () => {
  class UnauthorizedError extends Error {}
  return { requireAdmin: () => requireAdmin(), UnauthorizedError };
});

const { getProfile, saveProfile } = await import("@/server/profile");
const { saveProfileAction } = await import("@/app/admin/(dashboard)/profile/actions");

const valid = {
  name: "Ahmed Khaled",
  headline: "Junior AI Engineer",
  about: "About me.",
  careerGoals: "",
  available: true,
  availabilityText: "Available for remote roles",
  preferredRoles: ["Junior AI Engineer"],
  contactEmail: "",
  socialLinks: [{ label: "GitHub", url: "https://github.com/Ahmedkhaled51" }],
  cvMediaId: null,
};

async function insertMedia(format: string): Promise<string> {
  const [row] = await testDb
    .insert(media)
    .values({ cloudinaryPublicId: `x-${format}`, url: `https://res.cloudinary.com/d/raw/upload/x.${format}`, format, bytes: 10, alt: "Ahmed Khaled CV" })
    .returning({ id: media.id });
  return row.id;
}

describe("profile", () => {
  beforeEach(async () => {
    testDb = await createTestDb();
    requireAdmin.mockReset();
    requireAdmin.mockResolvedValue({ userId: "u", email: "a@x.test" });
  });

  it("returns empty defaults when the row is missing", async () => {
    const p = await getProfile(testDb);
    expect(p).toMatchObject({ name: "", headline: "", available: true, socialLinks: [], cvMediaId: null, cv: null });
  });

  it("round-trips save then get (upsert of row 1)", async () => {
    await saveProfile(testDb, profileInputSchema.parse(valid));
    await saveProfile(testDb, profileInputSchema.parse({ ...valid, headline: "Junior AI Engineer (remote)" }));
    expect(await testDb.select().from(profile)).toHaveLength(1);
    expect(await getProfile(testDb)).toMatchObject({ ...valid, headline: "Junior AI Engineer (remote)" });
  });

  it("allows an empty contact email but not a malformed one", () => {
    expect(profileInputSchema.safeParse(valid).success).toBe(true);
    expect(profileInputSchema.safeParse({ ...valid, contactEmail: "not-an-email" }).success).toBe(false);
  });

  it("refuses an http: social link", async () => {
    const r = await saveProfileAction({ ...valid, socialLinks: [{ label: "Site", url: "http://example.com" }] });
    expect(r).toMatchObject({ ok: false, error: "VALIDATION" });
  });

  it("refuses a CV that is not a PDF, and accepts a PDF", async () => {
    const png = await insertMedia("png");
    const bad = await saveProfileAction({ ...valid, cvMediaId: png });
    expect(bad).toMatchObject({ ok: false, error: "VALIDATION", issues: [{ path: "cvMediaId", message: "CV must be a PDF" }] });

    const pdf = await insertMedia("pdf");
    expect(await saveProfileAction({ ...valid, cvMediaId: pdf })).toEqual({ ok: true, data: undefined });
    expect((await getProfile(testDb)).cv).toMatchObject({ id: pdf, format: "pdf" });
  });

  it("returns UNAUTHORIZED without a session", async () => {
    const { UnauthorizedError } = await import("@/server/require-admin");
    requireAdmin.mockRejectedValue(new UnauthorizedError());
    expect(await saveProfileAction(valid)).toEqual({ ok: false, error: "UNAUTHORIZED" });
  });
});

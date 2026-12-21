import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DB } from "@/db/client";
import { projects } from "@/db/schema";
import { createTestDb } from "../helpers/test-db";

let testDb: DB;
const requireAdmin = vi.fn();

vi.mock("@/db/client", () => ({ getDb: () => testDb }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/server/require-admin", async () => {
  class UnauthorizedError extends Error {}
  return { requireAdmin: () => requireAdmin(), UnauthorizedError };
});

const { UnauthorizedError } = await import("@/server/require-admin");
const { saveProjectAction, deleteProjectAction, setPublishStateAction } = await import(
  "@/app/admin/(dashboard)/projects/actions"
);

const valid = { title: "Test Project", category: "ai_engineering", summary: "Short." };

describe("project server actions", () => {
  beforeEach(async () => {
    testDb = await createTestDb();
    requireAdmin.mockReset();
  });

  it("returns UNAUTHORIZED and writes nothing when the session has expired", async () => {
    requireAdmin.mockRejectedValue(new UnauthorizedError());
    const result = await saveProjectAction(null, valid);
    expect(result).toEqual({ ok: false, error: "UNAUTHORIZED" });
    expect(await testDb.select().from(projects)).toHaveLength(0);
  });

  it("returns VALIDATION with field issues for invalid input", async () => {
    requireAdmin.mockResolvedValue({ userId: "u", email: "a@x.test" });
    const result = await saveProjectAction(null, { ...valid, title: "" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toBe("VALIDATION");
    expect(result.issues?.some((i) => i.path === "title")).toBe(true);
  });

  it("creates, publishes and deletes when authorized", async () => {
    requireAdmin.mockResolvedValue({ userId: "u", email: "a@x.test" });
    const created = await saveProjectAction(null, valid);
    expect(created).toMatchObject({ ok: true, data: { slug: "test-project" } });
    if (!created.ok) return;
    expect(await setPublishStateAction(created.data.id, "published")).toEqual({ ok: true, data: undefined });
    expect(await deleteProjectAction(created.data.id)).toEqual({ ok: true, data: undefined });
    expect(await testDb.select().from(projects)).toHaveLength(0);
  });

  it("refuses delete and publish without a session", async () => {
    requireAdmin.mockRejectedValue(new UnauthorizedError());
    expect(await deleteProjectAction("x")).toEqual({ ok: false, error: "UNAUTHORIZED" });
    expect(await setPublishStateAction("x", "published")).toEqual({ ok: false, error: "UNAUTHORIZED" });
  });

  it("rejects a cover that is not in the media library with a field issue, not an FK error", async () => {
    requireAdmin.mockResolvedValue({ userId: "u", email: "a@x.test" });
    const result = await saveProjectAction(null, { ...valid, coverId: "00000000-0000-4000-8000-000000000000" });
    expect(result).toMatchObject({ ok: false, error: "VALIDATION", issues: [{ path: "coverId" }] });
  });
});

import { asc } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { projects } from "@/db/schema";
import { createTestDb } from "../helpers/test-db";

const requireAdmin = vi.fn();
vi.mock("@/server/require-admin", () => {
  class UnauthorizedError extends Error {}
  return { requireAdmin: () => requireAdmin(), UnauthorizedError };
});

const { UnauthorizedError } = await import("@/server/require-admin");
const { asAdmin } = await import("@/server/admin-action");
const { reorder } = await import("@/server/ordering");

describe("asAdmin", () => {
  it("returns UNAUTHORIZED without running fn when the session is gone", async () => {
    requireAdmin.mockRejectedValueOnce(new UnauthorizedError());
    const fn = vi.fn();
    expect(await asAdmin(fn)).toEqual({ ok: false, error: "UNAUTHORIZED" });
    expect(fn).not.toHaveBeenCalled();
  });

  it("rethrows unexpected errors", async () => {
    requireAdmin.mockRejectedValueOnce(new Error("db down"));
    await expect(asAdmin(async () => ({ ok: true, data: 1 }))).rejects.toThrow("db down");
  });

  it("turns an unexpected failure inside fn into a SERVER result, so the form can say so", async () => {
    requireAdmin.mockResolvedValueOnce({ userId: "u", email: "a@x.test" });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await asAdmin(async () => {
      throw new Error("Chapter 123 not found");
    });
    expect(result).toEqual({
      ok: false,
      error: "SERVER",
      message: "Something went wrong on the server. Your changes are still here; try saving again.",
    });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("returns fn's result when authorized", async () => {
    requireAdmin.mockResolvedValueOnce({ userId: "u", email: "a@x.test" });
    expect(await asAdmin(async () => ({ ok: true, data: 42 }))).toEqual({ ok: true, data: 42 });
  });
});

describe("reorder", () => {
  it("sets order to each id's index", async () => {
    const db = await createTestDb();
    const rows = await db
      .insert(projects)
      .values(["a", "b", "c"].map((s) => ({ slug: s, title: s, category: "ai_engineering" as const })))
      .returning({ id: projects.id, slug: projects.slug });
    const id = (slug: string) => rows.find((r) => r.slug === slug)!.id;
    await reorder(db, projects, [id("c"), id("a"), id("b")]);
    const ordered = await db.select({ slug: projects.slug }).from(projects).orderBy(asc(projects.order));
    expect(ordered.map((r) => r.slug)).toEqual(["c", "a", "b"]);
  });
});

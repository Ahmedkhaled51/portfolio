import { beforeEach, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { experienceInputSchema, type ExperienceInput } from "@/lib/validation/experience";
import { createExperience, deleteExperience, listExperience, reorderExperience, updateExperience } from "@/server/experience";
import { createTestDb } from "../helpers/test-db";

const input = (o: Record<string, unknown> = {}): ExperienceInput =>
  experienceInputSchema.parse({ type: "internship", title: "Cloud Native Intern", organization: "Vodafone", ...o });

describe("experience", () => {
  let db: DB;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("refuses an end date before the start date", () => {
    const r = experienceInputSchema.safeParse({ ...input(), startDate: "2024-09", endDate: "2024-07" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toBe("End date is before the start date");
  });

  it("accepts month precision and an open end (present)", () => {
    const v = input({ startDate: "2024-07", endDate: "" });
    expect(v.startDate).toBe("2024-07-01");
    expect(v.endDate).toBeNull();
  });

  it("rejects a non-https credential link", () => {
    expect(experienceInputSchema.safeParse({ ...input(), credentialUrl: "http://example.com" }).success).toBe(false);
  });

  it("lists items grouped by type in their saved order", async () => {
    const a = await createExperience(db, input({ title: "BI Intern", organization: "ACT" }));
    const b = await createExperience(db, input({ title: "Financial Analysis Trainee", organization: "EgyptAir" }));
    await createExperience(db, input({ type: "education", title: "B.Sc. Business Analytics", organization: "ERU" }));
    await reorderExperience(db, [b.id, a.id]);
    const grouped = await listExperience(db);
    expect(grouped.internship.map((i) => i.title)).toEqual(["Financial Analysis Trainee", "BI Intern"]);
    expect(grouped.education.map((i) => i.title)).toEqual(["B.Sc. Business Analytics"]);
    expect(grouped.certification).toEqual([]);
  });

  it("updates and deletes", async () => {
    const { id } = await createExperience(db, input());
    await updateExperience(db, id, input({ location: "Cairo" }));
    expect((await listExperience(db)).internship[0].location).toBe("Cairo");
    await deleteExperience(db, id);
    expect((await listExperience(db)).internship).toEqual([]);
  });
});

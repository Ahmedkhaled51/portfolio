import { asc, eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import type { DB } from "@/db/client";
import { chapters, experienceItems, profile, projectMetrics, projects, settings, skillEvidence, skills } from "@/db/schema";
import { chapterSeeds } from "@/content/seed/chapters";
import { chapterDrafts } from "@/content/seed/chapter-drafts";
import { chapterInputSchema } from "@/lib/validation/chapter";
import { experienceSeeds } from "@/content/seed/experience";
import { skillSeeds } from "@/content/seed/skills";
import { profileSeed } from "@/content/seed/profile";
import { projectSeeds } from "@/content/seed/projects";
import { seedContent } from "@/content/seed";
import { createTestDb } from "../helpers/test-db";

describe("content seed", () => {
  let db: DB;
  beforeAll(async () => {
    db = await createTestDb();
    await seedContent(db);
    await seedContent(db); // idempotent
  });

  it("creates exactly the eight projects, with the right categories", async () => {
    const rows = await db.select().from(projects);
    const byCategory = (c: string) =>
      rows
        .filter((r) => r.category === c)
        .map((r) => r.title)
        .sort();
    expect(rows).toHaveLength(8);
    expect(byCategory("ai_engineering")).toEqual(
      ["CV-Scoring", "FRAUDX: Intelligent Credit Card Fraud Detection", "Mini-RAG", "Resume Categorization"].sort(),
    );
    expect(byCategory("data_analytics")).toEqual(
      [
        "Birth-Weight Modeling",
        "Power BI Dashboards",
        "Predicting Plane Delays with ML",
        "Predictive Health (NHANES)",
      ].sort(),
    );
  });

  it("keeps Plane Delays as a completed draft and publishes the rest", async () => {
    const rows = await db.select().from(projects);
    const plane = rows.find((r) => r.title === "Predicting Plane Delays with ML");
    expect(plane).toMatchObject({ status: "completed", publishState: "draft" });
    expect(rows.filter((r) => r.publishState === "published")).toHaveLength(7);
  });

  it("frames FRAUDX as collaborative with the honest real-data metrics", async () => {
    const [fraudx] = await db.select().from(projects).where(eq(projects.slug, "fraudx"));
    expect(fraudx.featured).toBe(true);
    expect(fraudx.contribution).toContain("collaborative");
    expect(fraudx.contribution).toContain("team of four");
    expect(fraudx.lesson).toBe("Next time: generate synthetic data from the training split only, and evaluate on real transactions.");
    const metrics = await db
      .select({ label: projectMetrics.label, value: projectMetrics.value, context: projectMetrics.context })
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, fraudx.id))
      .orderBy(asc(projectMetrics.order));
    const eu = "XGBoost · real test set · European dataset (285K transactions, 0.17% fraud)";
    expect(metrics).toEqual(
      expect.arrayContaining([
        { label: "Recall", value: "0.81", context: eu },
        { label: "Precision", value: "0.92", context: eu },
        { label: "F1", value: "0.86", context: eu },
        { label: "ROC-AUC", value: "0.974", context: eu },
      ]),
    );
    const simulated = metrics.filter((m) => m.context.includes("simulated"));
    expect(simulated.map((m) => m.value)).toEqual(["0.77", "0.95", "0.85", "0.996"]);
  });

  it("describes Mini-RAG as in progress and course-guided", async () => {
    const [mini] = await db.select().from(projects).where(eq(projects.slug, "mini-rag"));
    expect(mini.status).toBe("in_progress");
    expect(mini.summary).toContain("course-guided");
  });

  it("fills the profile once", async () => {
    const rows = await db.select().from(profile);
    expect(rows).toHaveLength(1);
    expect(rows[0].headline).toBe("Junior AI Engineer");
  });

  it("seeds the 12 chapters as title-only drafts in spec order", async () => {
    const rows = await db.select().from(chapters).orderBy(asc(chapters.order));
    expect(rows.map((r) => r.title)).toEqual([
      "Prologue",
      "The Detour",
      "One Loop",
      "We Didn't Understand It, But We Did It",
      "Finding My Voice",
      "One Penalty Away",
      "First Steps",
      "First Flight",
      "The Graduation Year",
      "Still Part of It",
      "Back at the Desk",
      "Epilogue",
    ]);
    expect(rows.map((r) => r.slug).slice(0, 3)).toEqual(["prologue", "the-detour", "one-loop"]);
    expect(rows.at(-1)?.slug).toBe("epilogue");
    expect(rows.every((r) => r.publishState === "draft")).toBe(true);
  });

  it("fills each chapter with its first draft, still unpublished, within the book-page limits", async () => {
    const rows = await db.select().from(chapters).orderBy(asc(chapters.order));
    expect(chapterDrafts.map((d) => d.slug)).toEqual(chapterSeeds.map((c) => c.slug));
    for (const d of chapterDrafts) {
      expect(chapterInputSchema.safeParse({ title: "x", summary: d.summary, yearLabel: d.yearLabel, body: { type: "doc", content: [] } }).success).toBe(true);
    }
    const one = rows.find((r) => r.slug === "one-loop");
    expect(one?.summary).toContain("single loop");
    expect(JSON.stringify(one?.body)).toContain("exactly as I'd written it");
  });

  it("never overwrites a chapter Ahmed already edited", async () => {
    const { eq: whereEq } = await import("drizzle-orm");
    await db.update(chapters).set({ summary: "My own words." }).where(whereEq(chapters.slug, "prologue"));
    await seedContent(db);
    const [prologue] = await db.select().from(chapters).where(whereEq(chapters.slug, "prologue"));
    expect(prologue.summary).toBe("My own words.");
  });

  it("seeds experience from the brand profile, once", async () => {
    const rows = await db.select().from(experienceItems);
    expect(rows).toHaveLength(experienceSeeds.length);
    expect(rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "internship", title: "Cloud Native Intern", organization: "Vodafone", startDate: "2024-09-01" }),
        expect.objectContaining({ type: "achievement", title: "Gold Medal in Economics" }),
      ]),
    );
    const ecpc = rows.find((r) => r.title.startsWith("ECPC"));
    expect(ecpc?.startDate).toBe("2023-10-01"); // confirmed by Ahmed, 2026-12-20
    expect(rows.find((r) => r.title === "IEEE ICCA 2025 co-author")?.credentialUrl).toBe("https://ieeexplore.ieee.org/document/11430904");
  });

  it("seeds evidence-backed skills without levels, linked to FRAUDX", async () => {
    const rows = await db.select().from(skills);
    expect(rows).toHaveLength(skillSeeds.reduce((n, g) => n + g.skills.length, 0));
    expect(rows.some((r) => r.name.includes("%"))).toBe(false);
    const [fraudx] = await db.select({ id: projects.id }).from(projects).where(eq(projects.slug, "fraudx"));
    const [xgb] = rows.filter((r) => r.name === "XGBoost");
    const links = await db.select().from(skillEvidence).where(eq(skillEvidence.skillId, xgb.id));
    expect(links.map((l) => l.projectId)).toContain(fraudx.id);
  });

  it("inserts default settings once", async () => {
    expect(await db.select().from(settings)).toHaveLength(1);
  });

  it("contains no inflated claims, phone number or birth year", () => {
    const all = JSON.stringify({ projectSeeds, profileSeed, chapterSeeds, chapterDrafts, experienceSeeds, skillSeeds });
    expect(all.toLowerCase()).not.toContain("tumor");
    expect(all.toLowerCase()).not.toContain("military");
    expect(all).not.toContain("99.2");
    expect(all).not.toContain("95% reduction");
    expect(all).not.toMatch(/\+20\s?\d/);
    expect(all).not.toContain("2004");
  });
});

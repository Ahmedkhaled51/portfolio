import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("turns a project title into a lowercase hyphenated slug", () => {
    expect(slugify("FRAUDX: Intelligent Credit Card Fraud Detection")).toBe(
      "fraudx-intelligent-credit-card-fraud-detection",
    );
  });

  it("strips accents and collapses punctuation", () => {
    expect(slugify("  Café — Data & AI!!  ")).toBe("cafe-data-ai");
  });

  it("falls back to 'untitled' when nothing usable remains", () => {
    expect(slugify("مشروع")).toBe("untitled");
  });
});

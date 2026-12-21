import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

// Exact values from the spec (§10) / plan Global Constraints.
const tokens: Record<string, string> = {
  "night-950": "#0b1030",
  "night-900": "#151c4a",
  "night-800": "#232a63",
  "periwinkle-400": "#8e97e6",
  "mist-100": "#d7dafa",
  "white-50": "#f2f3ff",
  "lantern-400": "#ffc37a",
  "paper-50": "#f3ead8",
  "ink-900": "#2a2440",
  "ok-400": "#6ee7a8",
};

describe("Navy Lanterns design tokens", () => {
  for (const [name, hex] of Object.entries(tokens)) {
    it(`defines --color-${name} as ${hex}`, () => {
      expect(css).toContain(`--color-${name}: ${hex};`);
    });
  }

  it("uses the lantern colour for the primary action and focus ring", () => {
    expect(css).toMatch(/--primary:\s*var\(--color-lantern-400\);/);
    expect(css).toMatch(/--ring:\s*var\(--color-lantern-400\);/);
  });
});

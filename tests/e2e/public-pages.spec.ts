import { expect, test } from "@playwright/test";
import { E2E_CHAPTERS, E2E_PROJECTS } from "./fixtures";

const PAGES: [string, string | RegExp][] = [
  ["/", "Better than I was yesterday."],
  ["/projects", "Projects"],
  ["/journal", "Journal"],
  ["/journey", /My story/],
  ["/about", /Ahmed Khaled|About/],
  ["/contact", /Let's grab a coffee/],
  ["/secret", "Secret Journal"],
  ["/photos", "Through my lens"],
];

for (const [path, heading] of PAGES) {
  test(`${path} opens with its heading and the site menu`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Projects" }).first()).toBeVisible();
  });
}

test("home scrolls from the journey to projects to the coffee section, without drafts", async ({ page }) => {
  await page.goto("/");
  const journey = page.locator("#journey");
  await expect(journey).toContainText(E2E_CHAPTERS.published.title);
  await expect(page.getByText(E2E_CHAPTERS.draft.title)).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Featured projects" })).toContainText(E2E_PROJECTS.ai.title);
  await expect(page.getByRole("heading", { level: 2, name: /Let's grab a coffee/ })).toBeVisible();
});

test("chapter pages: published opens, draft is a 404", async ({ page }) => {
  expect((await page.goto(`/journey/${E2E_CHAPTERS.published.slug}`))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: E2E_CHAPTERS.published.title })).toBeVisible();
  expect((await page.goto(`/journey/${E2E_CHAPTERS.draft.slug}`))?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page isn't on the map." })).toBeVisible();
});

test("SEO basics: page titles, robots and sitemap", async ({ page, request }) => {
  await page.goto("/about");
  // The template comes from Admin → Settings (the settings e2e may have changed its separator).
  await expect(page).toHaveTitle(/^About . Ahmed Khaled$/);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/projects/");
});

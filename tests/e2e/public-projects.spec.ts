import { expect, test } from "@playwright/test";
import { E2E_PROJECTS } from "./fixtures";

test("the projects page lists published projects and the category tabs filter them", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByRole("heading", { name: "Projects", level: 1 })).toBeVisible();
  const list = page.getByRole("list", { name: "Projects" });
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.ai.title })).toBeVisible();
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.data.title })).toBeVisible();
  await expect(page.getByText(E2E_PROJECTS.draft.title)).toHaveCount(0);

  await page.getByRole("link", { name: "Data & Analytics" }).click();
  await expect(page).toHaveURL(/\?category=data_analytics$/);
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.data.title })).toBeVisible();
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.ai.title })).toHaveCount(0);

  await page.getByRole("link", { name: "AI Engineering" }).click();
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.ai.title })).toBeVisible();
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.data.title })).toHaveCount(0);

  await page.getByRole("link", { name: "All", exact: true }).click();
  await expect(list.getByRole("heading", { name: E2E_PROJECTS.data.title })).toBeVisible();
});

test("a project page shows its sections and metric tiles with context", async ({ page }) => {
  await page.goto(`/projects/${E2E_PROJECTS.ai.slug}`);
  await expect(page.getByRole("heading", { name: E2E_PROJECTS.ai.title, level: 1 })).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(E2E_PROJECTS.ai.title));
  await expect(page.getByRole("heading", { name: "Problem" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Motivation" })).toHaveCount(0); // empty → skipped
  // Tiles are grouped under their context line (one group per dataset).
  const group = page.getByRole("list", { name: /^Metrics: XGBoost · real test set/ }).first();
  await expect(group.getByRole("listitem").filter({ hasText: "Recall" })).toContainText("0.81");
});

test("a draft's URL returns 404 without leaking its title", async ({ page }) => {
  const response = await page.goto(`/projects/${E2E_PROJECTS.draft.slug}`);
  expect(response?.status()).toBe(404);
  await expect(page).not.toHaveTitle(new RegExp(E2E_PROJECTS.draft.title));
  await expect(page.getByText(E2E_PROJECTS.draft.title)).toHaveCount(0);
});

test("a script in a summary is shown as text and never runs", async ({ page }) => {
  let dialogFired = false;
  page.on("dialog", async (dialog) => {
    dialogFired = true;
    await dialog.dismiss();
  });
  await page.goto(`/projects/${E2E_PROJECTS.xss.slug}`);
  await expect(page.getByText(E2E_PROJECTS.xss.summary, { exact: true })).toBeVisible();
  await page.goto("/projects");
  await expect(page.getByText(E2E_PROJECTS.xss.summary, { exact: true })).toBeVisible();
  expect(dialogFired).toBe(false);
});

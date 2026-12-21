import { expect, test } from "@playwright/test";
import { E2E_PROJECTS } from "./fixtures";
import { loginAsAdmin } from "./helpers/admin";

test("add an internship, then refuse an end date before the start", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/experience");
  await page.getByRole("button", { name: "Add item" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Type").selectOption("internship");
  await dialog.getByLabel("Title").fill("Cloud Native Intern");
  await dialog.getByLabel("Organization").fill("Vodafone");
  await dialog.getByLabel("Start (YYYY-MM)").fill("2024-09");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("list", { name: "Internships" })).toContainText("Cloud Native Intern");

  await page.getByRole("button", { name: "Add item" }).click();
  await dialog.getByLabel("Title").fill("Backwards");
  await dialog.getByLabel("Start (YYYY-MM)").fill("2024-09");
  await dialog.getByLabel("End (YYYY-MM, empty = present)").fill("2024-01");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByText("End date is before the start date")).toBeVisible();
});

test("add a skill backed by a project", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/skills");
  await page.getByRole("button", { name: "Add skill" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Group").fill("ML / DL");
  await dialog.getByLabel("Skill").fill("XGBoost");
  await dialog.getByRole("checkbox", { name: E2E_PROJECTS.ai.title }).check();
  await dialog.getByRole("button", { name: "Save" }).click();

  const group = page.getByRole("region", { name: "ML / DL" });
  await expect(group).toContainText("XGBoost");
  await expect(group).toContainText(E2E_PROJECTS.ai.title);
  await expect(page.getByText("%")).toHaveCount(0);
});

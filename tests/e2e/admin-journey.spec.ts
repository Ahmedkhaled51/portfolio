import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin";

test("create a chapter, place its lantern, and publish it", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/journey");
  await page.getByRole("link", { name: "New chapter" }).click();
  await page.getByLabel("Title").fill("One Loop");
  await page.getByLabel("Year label").fill("2021");

  // No map image yet: the picker explains why and offers number inputs.
  await expect(page.getByText("Add the journey map image in Settings to place lanterns by clicking")).toBeVisible();
  await page.getByLabel("Lantern X (0–1)").fill("0.42");
  await page.getByLabel("Lantern Y (0–1)").fill("0.3");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/admin\/journey\/[0-9a-f-]{36}$/, { timeout: 15_000 });

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();

  await page.goto("/admin/journey");
  const item = page.getByRole("list", { name: "Chapters order" }).getByRole("listitem").filter({ hasText: "One Loop" });
  await expect(item).toContainText("2021");
  await expect(item).toContainText("Lantern placed");
  await expect(item).toContainText("Published");
});

test("a lantern outside the map is refused", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/journey/new");
  await page.getByLabel("Title").fill("Out of bounds");
  await page.getByLabel("Lantern X (0–1)").fill("1.5");
  await page.getByLabel("Lantern Y (0–1)").fill("0.5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Must be between 0 and 1")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/journey\/new$/);
});

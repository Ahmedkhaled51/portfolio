import { expect, test } from "@playwright/test";

test("home page leads with the motto and Ahmed's name and role", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Better than I was yesterday.");
  await expect(page.getByRole("main").getByText("Junior AI Engineer").first()).toBeVisible();
});

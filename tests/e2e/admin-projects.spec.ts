import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin";

async function createDraft(page: Page, title: string) {
  await page.goto("/admin/projects");
  await page.getByRole("link", { name: "New project" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Category").selectOption("ai_engineering");
  await page.getByLabel("Summary").fill("An end-to-end test project.");
  await page.getByRole("button", { name: "Add metric" }).click();
  await page.getByLabel("Metric 1 label").fill("Recall");
  await page.getByLabel("Metric 1 value").fill("0.81");
  await page.getByLabel("Metric 1 context").fill("XGBoost · real test set");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/projects\/[0-9a-f-]{36}$/);
}

test("create a draft, publish it, then delete it with confirmation", async ({ page }) => {
  await loginAsAdmin(page);
  await createDraft(page, "Test Project");

  await page.goto("/admin/projects");
  const row = page.getByRole("row", { name: /Test Project/ });
  await expect(row).toContainText("Draft");

  await row.getByRole("link", { name: "Test Project" }).click();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();

  await page.goto("/admin/projects");
  await expect(page.getByRole("row", { name: /Test Project/ })).toContainText("Published");

  await page.getByRole("row", { name: /Test Project/ }).getByRole("link", { name: "Test Project" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toContainText("Delete “Test Project”?");
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/admin\/projects$/);
  await expect(page.getByRole("row", { name: /Test Project/ })).toHaveCount(0);
});

test("an expired session keeps the typed values and explains what happened", async ({ page, context }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/projects/new");
  await page.getByLabel("Title").fill("Unsaved work");
  await page.getByLabel("Category").selectOption("data_analytics");
  await context.clearCookies();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "sign in in a new tab" })).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Unsaved work");
});

test("projects can be reordered with the keyboard and the order persists", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/projects");
  const order = page.getByRole("list", { name: "Projects order" });
  const items = order.getByRole("listitem");
  // The list streams in after the page shell; wait for it before reading it.
  await expect(items.nth(1)).toBeVisible();
  const before = await items.allInnerTexts();
  const last = before[before.length - 1].trim();

  // Move the last project up by one place (Space picks up, ArrowUp moves, Space drops).
  // Under load the handle can get focus before its keyboard listeners are attached, so
  // retry the pick-up until dnd-kit marks the handle as dragging (aria-pressed="true").
  const handle = order.getByRole("button", { name: `Reorder ${last}` });
  await expect(async () => {
    await handle.focus();
    await page.keyboard.press("Space");
    await expect(handle).toHaveAttribute("aria-pressed", "true", { timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  // ArrowUp can also arrive before dnd-kit has measured the list, leaving the item over itself.
  // Its live region names the dragged item and the current target; move until they differ.
  const live = page.getByRole("status").filter({ hasText: /draggable item/i });
  const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  const ids = async () => (await live.textContent())?.match(uuid) ?? [];
  const self = (await ids())[0];
  expect(self).toBeTruthy();
  await expect(async () => {
    await page.keyboard.press("ArrowUp");
    await expect.poll(async () => (await ids())[1] ?? self, { timeout: 1_000 }).not.toBe(self);
  }).toPass({ timeout: 15_000 });
  await page.keyboard.press("Space");
  await expect(page.getByText("Order saved")).toBeVisible();

  await page.reload();
  const after = page.getByRole("list", { name: "Projects order" }).getByRole("listitem");
  await expect(after.nth(before.length - 2)).toHaveText(last);
  await expect(after.nth(before.length - 1)).toHaveText(before[before.length - 2].trim());
});

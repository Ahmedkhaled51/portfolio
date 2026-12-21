import { expect, test } from "@playwright/test";
import { E2E_MESSAGE } from "./fixtures";
import { loginAsAdmin } from "./helpers/admin";

test("read a message as plain text, mark it read, and the unread badge clears", async ({ page }) => {
  await loginAsAdmin(page);
  const nav = page.getByRole("navigation", { name: "Admin" });
  await expect(nav.getByRole("link", { name: /Messages.*1 unread/ })).toBeVisible();

  await nav.getByRole("link", { name: /Messages/ }).click();
  const message = page.getByRole("article").filter({ hasText: E2E_MESSAGE.name });
  // The HTML in the body is shown as text, never rendered.
  await expect(message.getByText("Hello <b>Ahmed</b>")).toBeVisible();
  await expect(message.locator("b")).toHaveCount(0);
  await expect(message.getByRole("link", { name: E2E_MESSAGE.email })).toHaveAttribute("href", `mailto:${E2E_MESSAGE.email}`);

  await message.getByRole("button", { name: "Mark as read" }).click();
  await expect(message.getByRole("button", { name: "Mark as unread" })).toBeVisible();
  await expect(nav.getByRole("link", { name: /unread/ })).toHaveCount(0);
});

test("extras: add to the watchlist and keep one star-code snippet", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/extras");
  await page.getByRole("tab", { name: "Watchlist" }).click();
  await page.getByLabel("Title").fill("Dark");
  await page.getByLabel("Format").selectOption("series");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("list", { name: "Watchlist" })).toContainText("Dark");

  await page.getByRole("tab", { name: "Snippet" }).click();
  await page.getByLabel("Title").fill("Stars in one loop");
  await page.getByLabel("Code").fill("for (int i = 0; i < n; i++) {}");
  await page.getByRole("button", { name: "Save snippet" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Snippet" }).click();
  await expect(page.getByLabel("Code")).toHaveValue("for (int i = 0; i < n; i++) {}");
});

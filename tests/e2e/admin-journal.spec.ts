import { expect, test } from "@playwright/test";
import { E2E_POSTS } from "./fixtures";
import { loginAsAdmin } from "./helpers/admin";

test("draft → preview (admin only) → publish → visible to everyone", async ({ page, browser }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/journal");
  await page.getByRole("link", { name: "New post" }).click();
  await page.getByLabel("Title").fill("My First Note");
  await page.getByLabel("Category").selectOption("reflection");
  await page.getByRole("textbox", { name: "Body" }).click();
  await page.keyboard.type("Writing my first journal entry.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/journal\/[0-9a-f-]{36}$/);

  // Preview opens the real post page with the draft and a preview bar.
  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Preview" }).click();
  const preview = await popup;
  await expect(preview.getByRole("heading", { name: "My First Note", level: 1 })).toBeVisible();
  await expect(preview.getByText("Writing my first journal entry.")).toBeVisible();
  await expect(preview.getByText("Preview mode")).toBeVisible();
  await preview.close();

  // Not visible publicly yet.
  const visitor = await browser.newContext();
  const visitorPage = await visitor.newPage();
  expect((await visitorPage.goto("/journal/my-first-note"))?.status()).toBe(404);

  await page.getByRole("button", { name: "Publish now" }).click();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();

  const response = await visitorPage.goto("/journal/my-first-note");
  expect(response?.status()).toBe(200);
  await expect(visitorPage.getByRole("heading", { name: "My First Note", level: 1 })).toBeVisible();
  await expect(visitorPage.getByText("Preview mode")).toHaveCount(0);
  await visitor.close();
});

test("a scheduled post is 404 until its time", async ({ page }) => {
  expect((await page.goto(`/journal/${E2E_POSTS.scheduled.slug}`))?.status()).toBe(404);
  expect((await page.goto(`/journal/${E2E_POSTS.published.slug}`))?.status()).toBe(200);
});

test("a leftover preview cookie without an admin session shows nothing", async ({ page, context }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/journal");
  await page.getByRole("link", { name: E2E_POSTS.draft.title }).click();
  const popup = page.waitForEvent("popup");
  await page.getByRole("link", { name: "Preview" }).click();
  const preview = await popup;
  await expect(preview.getByRole("heading", { name: E2E_POSTS.draft.title, level: 1 })).toBeVisible();
  await preview.close();

  // Keep only the draft-mode cookie: the admin session is gone.
  const bypass = (await context.cookies()).filter((c) => c.name === "__prerender_bypass");
  expect(bypass).toHaveLength(1);
  await context.clearCookies();
  await context.addCookies(bypass);

  const response = await page.goto(`/journal/${E2E_POSTS.draft.slug}`);
  expect(response?.status()).toBe(404);
  await expect(page.getByText(E2E_POSTS.draft.title)).toHaveCount(0);
});

test("autosave after the session expires shows one banner and keeps the text", async ({ page, context }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/journal");
  await page.getByRole("link", { name: E2E_POSTS.draft.title }).click();
  await expect(page.getByRole("textbox", { name: "Body" })).toBeVisible();
  await context.clearCookies();

  await page.getByRole("textbox", { name: "Body" }).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" Unsaved thoughts.");
  await page.waitForTimeout(11_000);

  await expect(page.getByRole("alert").filter({ hasText: "Your session expired" })).toHaveCount(1);
  await expect(page.getByRole("textbox", { name: "Body" })).toContainText("Unsaved thoughts.");
  await page.waitForTimeout(11_000);
  await expect(page.getByRole("alert").filter({ hasText: "Your session expired" })).toHaveCount(1);
});

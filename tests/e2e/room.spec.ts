import { expect, test } from "@playwright/test";
import { E2E_CHAPTERS } from "./fixtures";

test("the room's objects are real links and buttons", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Better than\s*I was yesterday\./);
  // The room becomes clickable once the words have flown past.
  await page.mouse.wheel(0, 2000);
  await expect(page.locator(".hero-scroll")).toHaveAttribute("data-words-gone", "");
  await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 0.9, behavior: "instant" }));
  const room = page.locator(".room");
  await expect(room.getByRole("img", { name: /Ahmed at his desk/ })).toBeVisible();
  await expect(room.getByRole("link", { name: "Projects", exact: true })).toHaveAttribute("href", "/projects");
  await expect(room.getByRole("link", { name: "Journal", exact: true })).toHaveAttribute("href", "/journal");
  await expect(room.getByRole("link", { name: "About me", exact: true })).toHaveAttribute("href", "/about");
  await expect(room.getByRole("link", { name: "Let's grab a coffee" })).toHaveAttribute("href", "#contact");
  await expect(room.getByRole("link", { name: /secret journal/ })).toHaveAttribute("href", "/secret");

  await room.getByRole("button", { name: /one-loop star program/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  const lamp = room.getByRole("button", { name: /toggle calm mode/ });
  await lamp.click();
  await expect(page.locator("html")).toHaveAttribute("data-calm", "");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-calm", "");
  await page.locator(".room").getByRole("button", { name: /toggle calm mode/ }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-calm");
});

test("the journey map lights a lantern as the reader reaches a chapter", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.getByRole("heading", { name: E2E_CHAPTERS.published.title }).scrollIntoViewIfNeeded();
  await expect(page.locator("#journey figcaption")).toHaveText(/^Lantern 1 of \d+$/);
});

import { expect, test } from "@playwright/test";
import { readTestAdmin } from "./helpers/admin";

test("visiting /admin while logged out redirects to the login page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
});

test("public sign-up is disabled", async ({ request }) => {
  const res = await request.post("/api/auth/sign-up/email", {
    data: { email: "intruder@example.test", password: "a-long-password-123", name: "Intruder" },
  });
  expect(res.ok()).toBe(false);
});

test("the 11th wrong sign-in within a minute is rate limited (429)", async ({ request }) => {
  const { email } = readTestAdmin();
  const statuses: number[] = [];
  for (let i = 0; i < 11; i++) {
    const res = await request.post("/api/auth/sign-in/email", {
      data: { email, password: `wrong-password-${i}` },
      headers: { "x-forwarded-for": "203.0.113.7" },
    });
    statuses.push(res.status());
  }
  expect(statuses.slice(0, 10).every((s) => s !== 429)).toBe(true);
  expect(statuses[10]).toBe(429);
});

test("pressing Sign in before the page's JavaScript is ready never puts the password in the URL", async ({ browser }) => {
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const page = await noJs.newPage();
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("someone@example.test");
  await page.getByLabel("Password").fill("not-a-real-password-123");
  await page.getByRole("button", { name: "Sign in" }).click({ force: true, timeout: 3_000 }).catch(() => {});
  await page.waitForTimeout(1_000);
  expect(page.url()).not.toContain("password");
  expect(page.url()).not.toContain("not-a-real-password");
  await noJs.close();
});

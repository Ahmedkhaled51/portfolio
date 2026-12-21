import { expect, test } from "@playwright/test";
import { E2E_PROJECTS } from "./fixtures";
import { loginAsAdmin } from "./helpers/admin";

test("after login with 2FA the admin sees the overview with live counts", async ({ page }) => {
  await loginAsAdmin(page);
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  await expect(page.getByTestId("count-projects-total")).toHaveText(String(Object.keys(E2E_PROJECTS).length));
  // The seeded message may already be read by admin-messages-extras.spec, so compare with the sidebar badge.
  const unread = Number(await page.getByTestId("count-unread-messages").textContent());
  const badge = page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: /unread/ });
  if (unread > 0) await expect(badge).toHaveAccessibleName(new RegExp(`${unread} unread`));
  else await expect(badge).toHaveCount(0);
});

test("every ready sidebar module is a real link to a page titled with its name", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAsAdmin(page);
  const nav = page.getByRole("navigation", { name: "Admin" });
  const ready = ["Projects", "Journal", "Profile", "Journey", "Experience", "Skills", "Media", "Messages", "Extras", "Settings"];
  for (const name of ready) {
    await nav.getByRole("link", { name: new RegExp(`^${name}`) }).click();
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
  }
});

test("settings: a title template without %s is refused, a valid save sticks", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/settings");
  const template = page.getByLabel("Title template");
  await template.fill("Ahmed Khaled");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Must contain %s (where the page title goes)")).toBeVisible();

  await template.fill("%s | Ahmed Khaled");
  await page.getByLabel("Footer text").fill("Built with tea in Cairo");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Title template")).toHaveValue("%s | Ahmed Khaled");
  await expect(page.getByLabel("Footer text")).toHaveValue("Built with tea in Cairo");
});

test("the overview has quick links", async ({ page }) => {
  await loginAsAdmin(page);
  const main = page.getByRole("main");
  for (const [name, href] of [
    ["New project", "/admin/projects/new"],
    ["New post", "/admin/journal/new"],
    ["New chapter", "/admin/journey/new"],
    ["Read messages", "/admin/messages"],
  ]) {
    await expect(main.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
});

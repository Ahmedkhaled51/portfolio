import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin";

test("a visitor's message reaches the admin inbox", async ({ browser, page }) => {
  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto("/contact");
  await expect(v.getByRole("heading", { level: 1, name: /Let's grab a coffee/ })).toBeVisible();

  await v.getByLabel("Your name").fill("Hiring Manager");
  await v.getByLabel("Your email").fill("hm@example.test");
  await v.getByLabel("Message").fill("hi");
  await v.getByRole("button", { name: "Send message" }).click();
  await expect(v.getByText("A few more words, please")).toBeVisible();

  await v.getByLabel("Message").fill("We'd love to talk about a remote ML role.");
  await v.getByRole("button", { name: "Send message" }).click();
  await expect(v.getByRole("status").filter({ hasText: "Thank you" })).toBeVisible();
  await visitor.close();

  await loginAsAdmin(page);
  await page.goto("/admin/messages");
  await expect(page.getByRole("article").filter({ hasText: "Hiring Manager" })).toContainText("remote ML role");
});

test("/cv is a 404 without a CV, and otherwise redirects to the PDF", async ({ request }) => {
  // admin-profile.spec may already have attached a CV in this run.
  const response = await request.get("/cv", { maxRedirects: 0 });
  expect([404, 307]).toContain(response.status());
  if (response.status() === 307) expect(response.headers().location).toContain("/api/dev/fake-media/");
});

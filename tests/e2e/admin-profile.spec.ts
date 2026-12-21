import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin";

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");

test("edit the profile and attach a CV PDF", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/profile");
  await expect(page.getByRole("heading", { name: "Profile", level: 1 })).toBeVisible();

  await page.getByLabel("Name", { exact: true }).fill("Ahmed Khaled");
  await page.getByLabel("Headline").fill("Junior AI Engineer");
  await page.getByLabel("Social link 1 URL").fill("http://github.com/Ahmedkhaled51");
  await page.getByLabel("Social link 1 label").fill("GitHub");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Use a full https:// link")).toBeVisible();

  await page.getByLabel("Social link 1 URL").fill("https://github.com/Ahmedkhaled51");
  // An empty headline would show an error if the upload submitted the profile form too.
  await page.getByLabel("Headline").fill("");
  await page.getByRole("button", { name: "Choose CV (PDF)" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Choose a file").setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: PDF });
  await dialog.getByRole("button", { name: "Upload" }).click();
  await expect(dialog).toHaveCount(0);
  // Uploading must not also submit the profile form around the dialog.
  await expect(page.getByText("Headline is required")).toHaveCount(0);
  await page.getByLabel("Headline").fill("Junior AI Engineer");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Headline")).toHaveValue("Junior AI Engineer");
  await expect(page.getByRole("button", { name: "Remove CV (PDF)" })).toBeVisible();

  const cv = await page.request.get("/cv", { maxRedirects: 0 });
  expect(cv.status()).toBe(307);
});

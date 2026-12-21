import { expect, test, type Page } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin";

// A valid 1×1 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function openUploader(page: Page) {
  await page.goto("/admin/media");
  await expect(page.getByRole("heading", { name: "Media", level: 1 })).toBeVisible();
}

test("upload an image with alt text, see it in the library, then delete it", async ({ page }) => {
  await loginAsAdmin(page);
  await openUploader(page);
  await page.getByLabel("Choose a file").setInputFiles({ name: "tiny.png", mimeType: "image/png", buffer: PNG });
  await page.getByLabel("Alt text").fill("Test image");
  await page.getByRole("button", { name: "Upload" }).click();

  const card = page.getByRole("listitem").filter({ hasText: "Test image" });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Unused");

  await card.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete file" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Test image" })).toHaveCount(0);
});

test("an image over 10 MB is refused before upload", async ({ page }) => {
  await loginAsAdmin(page);
  await openUploader(page);
  await page
    .getByLabel("Choose a file")
    .setInputFiles({ name: "huge.png", mimeType: "image/png", buffer: Buffer.alloc(11 * 1024 * 1024, 1) });
  await expect(page.getByRole("alert").filter({ hasText: "Images must be 10 MB or smaller" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Upload" })).toBeDisabled();
});

test("an SVG is refused", async ({ page }) => {
  await loginAsAdmin(page);
  await openUploader(page);
  await page.getByLabel("Choose a file").setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  });
  await expect(page.getByRole("alert").filter({ hasText: "Use JPG, PNG, WebP or AVIF" })).toBeVisible();
});

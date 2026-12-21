import { expect, test } from "@playwright/test";
import { loginAsAdmin } from "./helpers/admin";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("a photo added in Extras shows on Through my lens", async ({ page, browser }) => {
  await loginAsAdmin(page);
  await page.goto("/admin/extras");
  await page.getByRole("tab", { name: "Photos" }).click();
  await page.getByRole("button", { name: "Choose Photo" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Choose a file").setInputFiles({ name: "nile.png", mimeType: "image/png", buffer: PNG });
  await dialog.getByLabel("Alt text").fill("Sunset over the Nile");
  await dialog.getByRole("button", { name: "Upload" }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByLabel("Caption").fill("Golden hour");
  await page.getByLabel("Place").fill("Cairo");
  await page.getByRole("button", { name: "Add photo" }).click();
  await expect(page.getByRole("list", { name: "Photos" })).toContainText("Golden hour");

  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto("/photos");
  await expect(v.getByRole("img", { name: "Sunset over the Nile" })).toBeVisible();
  await expect(v.getByText("Golden hour")).toBeVisible();
  await visitor.close();
});

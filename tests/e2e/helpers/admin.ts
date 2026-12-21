import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { TOTP } from "otpauth";

export type TestAdmin = { email: string; password: string; totpSecret: string };

/** The e2e admin created by `scripts/e2e-prepare.ts` before the dev server starts. */
export function readTestAdmin(): TestAdmin {
  return JSON.parse(readFileSync(join(process.cwd(), ".data", "e2e-admin.json"), "utf8")) as TestAdmin;
}

let clientCounter = 0;

/**
 * Signs in through the real login UI, including the TOTP step.
 * Each call looks like a different client (x-forwarded-for from the TEST-NET-2 range), because
 * the suite signs in more than the 10-per-minute limit allows from one address. The limit itself
 * is tested in auth.spec.ts.
 */
export async function loginAsAdmin(page: Page): Promise<void> {
  const admin = readTestAdmin();
  clientCounter += 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(process.pid + clientCounter) % 250 + 1}` });
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  const code = new TOTP({ secret: admin.totpSecret }).generate();
  await page.getByLabel("Authenticator code").fill(code);
  await page.getByRole("button", { name: "Verify" }).click();
  await page.waitForURL(/\/admin$/);
}

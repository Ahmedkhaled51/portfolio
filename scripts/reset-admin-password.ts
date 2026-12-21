/**
 * Sets a new password for the admin account. Run it yourself: `npm run admin:password`.
 * The password is typed here (shown as *), never passed as an argument. Signs out every session.
 */
import { loadEnvConfig } from "@next/env";
import { askHidden } from "./lib/ask-hidden";

loadEnvConfig(process.cwd());

async function main() {
  const { env } = await import("@/env");
  const { createDb } = await import("@/db/client");
  const { resetAdminPassword } = await import("./lib/create-admin");

  console.log(`New password for ${env.ADMIN_EMAIL}`);
  const password = await askHidden("New password (min 12 characters): ");
  const confirm = await askHidden("Repeat it: ");
  if (password.length < 12) throw new Error("Password must be at least 12 characters.");
  if (password !== confirm) throw new Error("The two passwords do not match. Nothing was changed.");

  await resetAdminPassword(createDb(env.DATABASE_URL), env.ADMIN_EMAIL, password);
  console.log("Password changed. Sign in at /admin/login with the new password.");
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

/**
 * Creates the single admin account. Run it yourself: `npm run seed:admin`.
 * The password is typed interactively (never passed as an argument or env var).
 * Refuses to run if any user already exists.
 */
import { loadEnvConfig } from "@next/env";
import { askHidden } from "./lib/ask-hidden";

loadEnvConfig(process.cwd());

async function main() {
  const { env } = await import("@/env");
  const { createDb } = await import("@/db/client");
  const { user } = await import("@/db/schema");
  const { createAdminUser } = await import("./lib/create-admin");

  const db = createDb(env.DATABASE_URL);
  const existing = await db.select({ id: user.id }).from(user).limit(1);
  if (existing.length > 0) {
    console.error("An admin user already exists. Nothing was changed.");
    process.exit(1);
  }

  console.log(`Creating the admin account for ${env.ADMIN_EMAIL}`);
  const password = await askHidden("Password (min 12 characters): ");
  const confirm = await askHidden("Repeat password: ");
  if (password.length < 12) throw new Error("Password must be at least 12 characters.");
  if (password !== confirm) throw new Error("Passwords do not match.");

  await createAdminUser(db, { email: env.ADMIN_EMAIL, name: env.ADMIN_NAME, password });
  console.log("Admin created. Sign in at /admin/login, then turn on 2FA at /admin/security.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

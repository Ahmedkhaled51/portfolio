/** Seeds the real projects and profile into DATABASE_URL. Safe to run more than once. */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { env } = await import("@/env");
  const { createDb } = await import("@/db/client");
  const { seedContent } = await import("@/content/seed");
  const { created, skipped } = await seedContent(createDb(env.DATABASE_URL));
  console.log(`Created ${created.length}: ${created.join(", ") || "none"}`);
  console.log(`Skipped (already there) ${skipped.length}: ${skipped.join(", ") || "none"}`);
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });

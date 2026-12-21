import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL ?? "";
const isPglite = url.startsWith("pglite://");

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  ...(isPglite
    ? { driver: "pglite", dbCredentials: { url: url.slice("pglite://".length) } }
    : { dbCredentials: { url } }),
});

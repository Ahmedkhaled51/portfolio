/** Copies the settings already saved in .env.launch to Vercel (production, stored as secrets). `npm run launch:push` */
import { readFileSync } from "node:fs";
import { copyToVercel } from "./lib/copy-to-vercel";

try {
  copyToVercel(readFileSync(".env.launch", "utf8"));
  console.log("\nVercel has all the settings.");
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

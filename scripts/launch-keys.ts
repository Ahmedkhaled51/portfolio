/**
 * Asks for the live-site keys, checks that each one works, and saves them to .env.launch
 * (git-ignored), then copies the live settings to the linked Vercel project (production only,
 * stored as secrets). Run it yourself: `npm run launch:keys`. Nothing typed here is shown.
 */
import { Pool } from "@neondatabase/serverless";
import { readFile, writeFile } from "node:fs/promises";
import { askHidden } from "./lib/ask-hidden";
import { copyToVercel } from "./lib/copy-to-vercel";
import { cleanPasted, setEnvValues } from "./lib/launch-keys";

const FILE = ".env.launch";

async function cloudinaryWorks(cloud: string, key: string, secret: string) {
  const ping = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/ping`, {
    headers: { authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` },
  });
  return ping.ok;
}

async function main() {
  const text = await readFile(FILE, "utf8");
  const saved = (name: string) => new RegExp(`^${name}=(.+)$`, "m").exec(text)?.[1]?.trim() ?? "";
  const cloud = saved("CLOUDINARY_CLOUD_NAME");
  if (!cloud) throw new Error(`CLOUDINARY_CLOUD_NAME is empty in ${FILE}.`);

  const url = cleanPasted(await askHidden("Neon connection string: "));
  if (!/^postgres(ql)?:\/\//.test(url)) throw new Error("That is not a Neon string. It must start with postgresql://");
  const pool = new Pool({ connectionString: url });
  try {
    await pool.query("select 1");
  } catch {
    throw new Error("Neon refused this string. Copy it again from Neon -> Connect. Nothing was saved.");
  } finally {
    await pool.end().catch(() => {});
  }
  console.log("    Neon works.");

  // Keys already in the file are only asked for again when they don't work.
  let key = saved("CLOUDINARY_API_KEY");
  let secret = saved("CLOUDINARY_API_SECRET");
  if (!key || !secret || !(await cloudinaryWorks(cloud, key, secret))) {
    key = cleanPasted(await askHidden("Cloudinary API Key: "));
    secret = cleanPasted(await askHidden("Cloudinary API Secret: "));
    if (!(await cloudinaryWorks(cloud, key, secret))) {
      throw new Error(`Cloudinary refused these keys for "${cloud}". Nothing was saved.`);
    }
  }
  console.log("    Cloudinary works.");

  const next = setEnvValues(text, { DATABASE_URL: url, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret });
  await writeFile(FILE, next);
  copyToVercel(next);
  console.log("\nAll done. The keys work, and Vercel has them. Tell Claude: done.");
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(`\n${error instanceof Error ? error.message : "Something went wrong."}`);
  process.exit(1);
});

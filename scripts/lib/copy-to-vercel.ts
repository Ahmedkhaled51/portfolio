import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const VERCEL_KEYS = [
  "DATABASE_URL",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "MEDIA_STORAGE",
  "ADMIN_EMAIL",
  "ADMIN_NAME",
  "BETTER_AUTH_URL",
  "BETTER_AUTH_SECRET",
];

/** Values go through stdin, never the command line. */
export function copyToVercel(text: string) {
  if (!existsSync(".vercel/project.json")) throw new Error("This folder is not linked to a Vercel project yet. Tell Claude.");
  for (const name of VERCEL_KEYS) {
    const value = new RegExp(`^${name}=(.+)$`, "m").exec(text)?.[1]?.trim();
    if (!value) throw new Error(`${name} is empty in .env.launch.`);
    // The network can fail for a moment, so each setting gets three tries.
    let error = "";
    for (let attempt = 1; attempt <= 3; attempt++) {
      const run = spawnSync(`vercel env add ${name} --environment production --sensitive --force --yes`, {
        input: value,
        shell: true,
        encoding: "utf8",
      });
      error = run.status === 0 ? "" : `${run.stdout}${run.stderr}`.split(value).join("<hidden>").trim().slice(-400);
      if (run.status === 0) break;
    }
    if (error) throw new Error(`Vercel did not accept ${name}:\n${error}\nThe keys are saved; run npm run launch:push to try again.`);
    console.log(`    Vercel: ${name} saved.`);
  }
}

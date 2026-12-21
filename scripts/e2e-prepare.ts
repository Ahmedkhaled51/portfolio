/**
 * Prepares a fresh PGlite database for the e2e run (DATABASE_URL_TEST):
 * wipes it, applies migrations, and creates the test admin with 2FA enabled.
 * Credentials go to .data/e2e-admin.json (gitignored) for the Playwright helpers.
 */
import { loadEnvConfig } from "@next/env";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { randomBytes } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DB } from "@/db/client";

loadEnvConfig(process.cwd());

async function main() {
  const { env } = await import("@/env");
  const schema = await import("@/db/schema");
  const { createAdminWithTwoFactor } = await import("./lib/create-admin");
  const { createProject, setPublishState } = await import("@/server/projects");
  const { projectInputSchema } = await import("@/lib/validation/project");
  const { E2E_PROJECTS, E2E_POSTS, E2E_MESSAGE, E2E_CHAPTERS } = await import("../tests/e2e/fixtures");
  const { createChapter, publishChapter } = await import("@/server/chapters");
  const { chapterInputSchema } = await import("@/lib/validation/chapter");
  const { createPost, publishPost } = await import("@/server/posts");
  const { postInputSchema } = await import("@/lib/validation/post");

  const url = env.DATABASE_URL_TEST;
  if (!url?.startsWith("pglite://")) throw new Error("DATABASE_URL_TEST must be a pglite:// URL");
  const dir = url.slice("pglite://".length);

  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: join(process.cwd(), "drizzle") });

  const admin = { email: env.ADMIN_EMAIL, name: env.ADMIN_NAME, password: randomBytes(18).toString("base64url") };
  const { totpSecret } = await createAdminWithTwoFactor(db as unknown as DB, admin);

  for (const { publish, slug: _slug, ...fields } of Object.values(E2E_PROJECTS)) {
    void _slug;
    const created = await createProject(db as unknown as DB, projectInputSchema.parse(fields));
    if (publish) await setPublishState(db as unknown as DB, created.id, "published");
  }

  for (const { title, publishOffsetMs } of Object.values(E2E_POSTS)) {
    const body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: `${title} body text.` }] }] };
    const post = await createPost(db as unknown as DB, postInputSchema.parse({ title, body, category: "learning_notes" }));
    if (publishOffsetMs !== null) await publishPost(db as unknown as DB, post.id, new Date(Date.now() + publishOffsetMs));
  }
  await db.insert(schema.messages).values(E2E_MESSAGE);
  for (const { title, slug, summary, publish } of Object.values(E2E_CHAPTERS)) {
    const body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: `${title} full text.` }] }] };
    const c = await createChapter(db as unknown as DB, chapterInputSchema.parse({ title, summary, body }), { slug });
    if (publish) await publishChapter(db as unknown as DB, c.id);
  }
  await client.close();

  mkdirSync(join(process.cwd(), ".data"), { recursive: true });
  writeFileSync(
    join(process.cwd(), ".data", "e2e-admin.json"),
    JSON.stringify({ email: admin.email, password: admin.password, totpSecret }, null, 2),
  );
  console.log("e2e database ready:", dir);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

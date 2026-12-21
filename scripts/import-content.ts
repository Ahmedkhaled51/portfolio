/**
 * Imports Ahmed's own files and confirmed details into DATABASE_URL, through the
 * configured media storage (local fake in dev, Cloudinary in production).
 * Safe to run more than once: a project that already has a cover, or a profile
 * that already has a CV, is left alone. Files come from content/import/ (git-ignored).
 *
 *   npm run import:content
 */
import { loadEnvConfig } from "@next/env";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

loadEnvConfig(process.cwd());

const DIR = join(process.cwd(), "content", "import");

const COVERS: { slug: string; file: string; type: string; alt: string }[] = [
  { slug: "resume-categorization", file: "resume-categorization.png", type: "image/png", alt: "Illustration of a résumé being reviewed with magnifying glasses" },
  { slug: "power-bi-dashboards", file: "power-bi-dashboards.jpeg", type: "image/jpeg", alt: "Illustration of a dark analytics dashboard with charts" },
  { slug: "birth-weight-modeling", file: "birth-weight-modeling.jpeg", type: "image/jpeg", alt: "Illustration of a baby before birth" },
  { slug: "fraudx", file: "fraudx.png", type: "image/png", alt: "FRAUDX logo: a credit card inside a shield" },
  { slug: "predictive-health-nhanes", file: "predictive-health-nhanes.png", type: "image/png", alt: "NHANES logo" },
];

async function main() {
  const { env } = await import("@/env");
  const { createDb } = await import("@/db/client");
  const schema = await import("@/db/schema");
  const { and, eq, isNull } = await import("drizzle-orm");
  const { getMediaStorage, saveUploadedMedia } = await import("@/server/media");
  const { storeFakeUpload } = await import("@/server/media/fake");
  type MediaKind = import("@/server/media/storage").MediaKind;

  const db = createDb(env.DATABASE_URL);
  const storage = getMediaStorage();

  /** Uploads one local file the same way the browser does, then saves the media row (re-checked server-side). */
  async function upload(file: string, type: string, kind: MediaKind, alt: string) {
    const bytes = await readFile(join(DIR, file));
    const blob = new File([bytes], file, { type });
    let publicId: string;
    if (process.env.MEDIA_STORAGE === "fake") {
      publicId = (await storeFakeUpload(kind, blob)).publicId;
    } else {
      const { uploadUrl, fields } = storage.signUpload(kind);
      const form = new FormData();
      for (const [k, v] of Object.entries(fields)) form.append(k, v);
      form.append("file", blob);
      const response = await fetch(uploadUrl, { method: "POST", body: form });
      if (!response.ok) throw new Error(`Upload of ${file} failed: ${response.status} ${await response.text()}`);
      publicId = ((await response.json()) as { public_id: string }).public_id;
    }
    const saved = await saveUploadedMedia(db, storage, { publicId, kind, alt });
    if (!saved.ok) throw new Error(`${file}: ${saved.message ?? saved.error}`);
    console.log(`uploaded ${file}`);
    return saved.data.id;
  }

  // Projects Ahmed removed (2026-12-20). Their cover goes too, when nothing else uses it.
  const { deleteProject } = await import("@/server/projects");
  const { deleteMedia } = await import("@/server/media");
  for (const slug of ["melbourne-housing-market"]) {
    const [p] = await db.select().from(schema.projects).where(eq(schema.projects.slug, slug));
    if (!p) continue;
    await deleteProject(db, p.id);
    if (p.coverId) await deleteMedia(db, storage, p.coverId);
    console.log(`removed project ${slug}`);
  }

  for (const c of COVERS) {
    const [p] = await db
      .select({ id: schema.projects.id })
      .from(schema.projects)
      .where(and(eq(schema.projects.slug, c.slug), isNull(schema.projects.coverId)));
    if (!p) {
      console.log(`skip ${c.slug} (missing, or already has a cover)`);
      continue;
    }
    const id = await upload(c.file, c.type, "image", c.alt);
    await db.update(schema.projects).set({ coverId: id }).where(eq(schema.projects.id, p.id));
  }

  const [profile] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
  if (!profile) throw new Error("Run npm run seed:content first (no profile row).");
  const hasCvFile = existsSync(join(DIR, "cv.pdf"));
  if (!profile.cvMediaId && !hasCvFile) console.log("skip CV (no content/import/cv.pdf); the site hides its CV links until one is added");
  const cvMediaId = profile.cvMediaId ?? (hasCvFile ? await upload("cv.pdf", "application/pdf", "cv", "Ahmed Khaled CV") : null);
  await db
    .update(schema.profile)
    .set({ cvMediaId, contactEmail: profile.contactEmail || "ahmedkhaled5186@gmail.com" })
    .where(eq(schema.profile.id, 1));

  // The defence-day photo goes to the library for chapter 8 ("The Graduation Year"), uncropped.
  const defenceAlt = "The FRAUDX team with their supervisors on defence day, in front of the project poster";
  const [hasDefence] = await db.select({ id: schema.media.id }).from(schema.media).where(eq(schema.media.alt, defenceAlt));
  const defenceId = hasDefence?.id ?? (await upload("defence-day.jpeg", "image/jpeg", "image", defenceAlt));
  await db
    .update(schema.chapters)
    .set({ illustrationId: defenceId })
    .where(and(eq(schema.chapters.slug, "the-graduation-year"), isNull(schema.chapters.illustrationId)));

  // Confirmed by Ahmed on 2026-12-20.
  await db
    .update(schema.experienceItems)
    .set({ credentialUrl: "https://ieeexplore.ieee.org/document/11430904" })
    .where(eq(schema.experienceItems.title, "IEEE ICCA 2025 co-author"));
  await db
    .update(schema.experienceItems)
    .set({ startDate: "2023-10-01" })
    .where(and(eq(schema.experienceItems.type, "achievement"), eq(schema.experienceItems.organization, "Egyptian Collegiate Programming Contest")));

  console.log("done");
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

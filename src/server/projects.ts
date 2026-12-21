import { and, asc, desc, eq, isNotNull, lte, ne, sql } from "drizzle-orm";
import type { DB } from "@/db/client";
import { media, projectMedia, projectMetrics, projects } from "@/db/schema";
import { mediaUrl } from "@/lib/media-url";
import { slugify } from "@/lib/slug";
import type { Metric, ProjectInput } from "@/lib/validation/project";
import { logActivity } from "@/server/activity";

export type { Metric };
export type ProjectCategory = "ai_engineering" | "data_analytics";
export type ProjectStatus = "completed" | "in_progress" | "archived";
export type PublishState = "draft" | "published";

export type ProjectListItem = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: ProjectCategory;
  status: ProjectStatus;
  featured: boolean;
  technologies: string[];
  /** Cloudinary-transformed cover URL (800 px in lists, 1200 px on the detail page). */
  coverUrl: string | null;
  publishState: PublishState;
  order: number;
  updatedAt: Date;
};

export type ProjectDetail = ProjectListItem & {
  year: string | null;
  role: string | null;
  teamSize: number | null;
  problem: string;
  motivation: string;
  solution: string;
  architecture: string;
  contribution: string;
  results: string;
  lesson: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  metrics: Metric[];
  architectureImageUrl: string | null;
  gallery: GalleryImage[];
};

export type GalleryImage = { url: string; alt: string; caption: string; width: number | null; height: number | null };

export type ProjectForEdit = ProjectInput & { id: string; slug: string; publishState: PublishState };

type ProjectRow = typeof projects.$inferSelect;

function toListItem(row: ProjectRow, coverRawUrl: string | null = null, coverWidth = 800): ProjectListItem {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: row.category,
    status: row.status,
    featured: row.featured,
    technologies: row.technologies,
    coverUrl: coverRawUrl ? mediaUrl(coverRawUrl, { width: coverWidth }) : null,
    publishState: row.publishState,
    order: row.order,
    updatedAt: row.updatedAt,
  };
}

/** `base`, or `base-2`, `base-3`… — the first slug no other project uses. */
export async function uniqueSlug(db: DB, base: string, excludeId?: string): Promise<string> {
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    const clash = await db
      .select({ id: projects.id })
      .from(projects)
      .where(excludeId ? and(eq(projects.slug, candidate), ne(projects.id, excludeId)) : eq(projects.slug, candidate))
      .limit(1);
    if (clash.length === 0) return candidate;
  }
}

function columnsFrom(input: ProjectInput) {
  const fields: Omit<ProjectInput, "metrics" | "gallery"> & { metrics?: unknown; gallery?: unknown } = { ...input };
  delete fields.metrics;
  delete fields.gallery;
  return {
    ...fields,
    year: fields.year ?? null,
    role: fields.role ?? null,
    teamSize: fields.teamSize ?? null,
    lesson: fields.lesson ?? null,
    githubUrl: fields.githubUrl ?? null,
    demoUrl: fields.demoUrl ?? null,
  };
}

async function replaceGallery(db: DB, projectId: string, gallery: ProjectInput["gallery"]): Promise<void> {
  await db.delete(projectMedia).where(eq(projectMedia.projectId, projectId));
  const seen = new Set<string>();
  const unique = gallery.filter((g) => !seen.has(g.mediaId) && seen.add(g.mediaId));
  if (unique.length > 0) {
    await db.insert(projectMedia).values(unique.map((g, order) => ({ projectId, mediaId: g.mediaId, caption: g.caption, order })));
  }
}

async function replaceMetrics(db: DB, projectId: string, metrics: Metric[]): Promise<void> {
  await db.delete(projectMetrics).where(eq(projectMetrics.projectId, projectId));
  if (metrics.length > 0) {
    await db.insert(projectMetrics).values(metrics.map((m, order) => ({ ...m, projectId, order })));
  }
}

export async function createProject(
  db: DB,
  input: ProjectInput,
  opts: { slug?: string } = {},
): Promise<{ id: string; slug: string }> {
  return db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    const slug = await uniqueSlug(t, opts.slug ? slugify(opts.slug) : slugify(input.title));
    const [row] = await t
      .insert(projects)
      .values({ ...columnsFrom(input), slug })
      .returning({ id: projects.id });
    await replaceMetrics(t, row.id, input.metrics);
    await replaceGallery(t, row.id, input.gallery);
    await logActivity(t, { action: "create", entity: "project", entityId: row.id });
    return { id: row.id, slug };
  });
}

/** Updates every field. The slug stays stable so shared links keep working. */
export async function updateProject(db: DB, id: string, input: ProjectInput): Promise<{ slug: string }> {
  return db.transaction(async (tx) => {
    const t = tx as unknown as DB;
    const [row] = await t
      .update(projects)
      .set(columnsFrom(input))
      .where(eq(projects.id, id))
      .returning({ slug: projects.slug });
    if (!row) throw new Error(`Project ${id} not found`);
    await replaceMetrics(t, id, input.metrics);
    await replaceGallery(t, id, input.gallery);
    await logActivity(t, { action: "update", entity: "project", entityId: id });
    return { slug: row.slug };
  });
}

export async function deleteProject(db: DB, id: string): Promise<void> {
  await db.delete(projects).where(eq(projects.id, id));
  await logActivity(db, { action: "delete", entity: "project", entityId: id });
}

/** Publishing sets publishedAt only the first time. */
export async function setPublishState(db: DB, id: string, state: PublishState): Promise<void> {
  await db
    .update(projects)
    .set({
      publishState: state,
      ...(state === "published" ? { publishedAt: sql`coalesce(${projects.publishedAt}, now())` } : {}),
    })
    .where(eq(projects.id, id));
  await logActivity(db, { action: state === "published" ? "publish" : "unpublish", entity: "project", entityId: id });
}

export async function listProjectsAdmin(db: DB): Promise<ProjectListItem[]> {
  const rows = await db
    .select({ project: projects, coverUrl: media.url })
    .from(projects)
    .leftJoin(media, eq(media.id, projects.coverId))
    .orderBy(asc(projects.order), desc(projects.updatedAt));
  return rows.map((r) => toListItem(r.project, r.coverUrl));
}

const isPublic = () =>
  and(eq(projects.publishState, "published"), isNotNull(projects.publishedAt), lte(projects.publishedAt, sql`now()`));

export async function listPublishedProjects(
  db: DB,
  opts: { category?: ProjectCategory } = {},
): Promise<ProjectListItem[]> {
  const rows = await db
    .select({ project: projects, coverUrl: media.url })
    .from(projects)
    .leftJoin(media, eq(media.id, projects.coverId))
    .where(opts.category ? and(isPublic(), eq(projects.category, opts.category)) : isPublic())
    .orderBy(desc(projects.featured), asc(projects.order), desc(projects.publishedAt));
  return rows.map((r) => toListItem(r.project, r.coverUrl));
}

export async function getPublishedProjectBySlug(db: DB, slug: string): Promise<ProjectDetail | null> {
  const [found] = await db
    .select({ project: projects, coverUrl: media.url })
    .from(projects)
    .leftJoin(media, eq(media.id, projects.coverId))
    .where(and(isPublic(), eq(projects.slug, slug)))
    .limit(1);
  if (!found) return null;
  const row = found.project;
  const [architecture] = row.architectureImageId
    ? await db.select({ url: media.url }).from(media).where(eq(media.id, row.architectureImageId))
    : [];
  const gallery = await db
    .select({ url: media.url, alt: media.alt, caption: projectMedia.caption, width: media.width, height: media.height })
    .from(projectMedia)
    .innerJoin(media, eq(media.id, projectMedia.mediaId))
    .where(eq(projectMedia.projectId, row.id))
    .orderBy(asc(projectMedia.order));
  const metrics = await db
    .select({ label: projectMetrics.label, value: projectMetrics.value, context: projectMetrics.context })
    .from(projectMetrics)
    .where(eq(projectMetrics.projectId, row.id))
    .orderBy(asc(projectMetrics.order));
  return {
    ...toListItem(row, found.coverUrl, 1200),
    year: row.year,
    role: row.role,
    teamSize: row.teamSize,
    problem: row.problem,
    motivation: row.motivation,
    solution: row.solution,
    architecture: row.architecture,
    contribution: row.contribution,
    results: row.results,
    lesson: row.lesson,
    githubUrl: row.githubUrl,
    demoUrl: row.demoUrl,
    metrics,
    architectureImageUrl: architecture ? mediaUrl(architecture.url, { width: 1600 }) : null,
    gallery: gallery.map((g) => ({ ...g, url: mediaUrl(g.url, { width: 1600 }), caption: g.caption ?? "" })),
  };
}

/** Admin edit form data, drafts included. */
export async function getProjectForEdit(db: DB, id: string): Promise<ProjectForEdit | null> {
  const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!row) return null;
  const metrics = await db
    .select({ label: projectMetrics.label, value: projectMetrics.value, context: projectMetrics.context })
    .from(projectMetrics)
    .where(eq(projectMetrics.projectId, id))
    .orderBy(asc(projectMetrics.order));
  const gallery = await db
    .select({ mediaId: projectMedia.mediaId, caption: projectMedia.caption })
    .from(projectMedia)
    .where(eq(projectMedia.projectId, id))
    .orderBy(asc(projectMedia.order));
  return {
    id: row.id,
    slug: row.slug,
    publishState: row.publishState,
    title: row.title,
    category: row.category,
    status: row.status,
    featured: row.featured,
    year: row.year,
    role: row.role,
    teamSize: row.teamSize,
    summary: row.summary,
    problem: row.problem,
    motivation: row.motivation,
    solution: row.solution,
    architecture: row.architecture,
    contribution: row.contribution,
    results: row.results,
    lesson: row.lesson,
    technologies: row.technologies,
    githubUrl: row.githubUrl,
    demoUrl: row.demoUrl,
    metrics,
    order: row.order,
    coverId: row.coverId,
    architectureImageId: row.architectureImageId,
    gallery: gallery.map((g) => ({ mediaId: g.mediaId, caption: g.caption ?? "" })),
  };
}

import type { MetadataRoute } from "next";
import { env } from "@/env";
import { getPublicChapters } from "@/server/public-chapters";
import { getPublicPosts } from "@/server/public-posts";
import { getPublicProjects } from "@/server/public-projects";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.BETTER_AUTH_URL.replace(/\/$/, "");
  const [projects, posts, chapters] = await Promise.all([getPublicProjects(), getPublicPosts(), getPublicChapters()]);
  return [
    ...["", "/projects", "/journal", "/journey", "/about", "/contact", "/photos"].map((p) => ({ url: `${base}${p}` })),
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, lastModified: p.updatedAt })),
    ...posts.map((p) => ({ url: `${base}/journal/${p.slug}`, lastModified: p.updatedAt })),
    ...chapters.map((c) => ({ url: `${base}/journey/${c.slug}` })),
  ];
}

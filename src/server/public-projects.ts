import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/db/client";
import {
  getPublishedProjectBySlug,
  listPublishedProjects,
  type ProjectCategory,
  type ProjectDetail,
  type ProjectListItem,
} from "@/server/projects";

/** Cached public reads. Admin actions call updateTag("projects") to refresh them. */
export async function getPublicProjects(category?: ProjectCategory): Promise<ProjectListItem[]> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");
  return listPublishedProjects(getDb(), { category });
}

export async function getPublicProject(slug: string): Promise<ProjectDetail | null> {
  "use cache";
  cacheTag("projects");
  cacheLife("hours");
  return getPublishedProjectBySlug(getDb(), slug);
}

export const PROJECT_CATEGORIES: { value: ProjectCategory; label: string }[] = [
  { value: "ai_engineering", label: "AI Engineering" },
  { value: "data_analytics", label: "Data & Analytics" },
];

export function parseCategory(value: unknown): ProjectCategory | undefined {
  return PROJECT_CATEGORIES.find((c) => c.value === value)?.value;
}

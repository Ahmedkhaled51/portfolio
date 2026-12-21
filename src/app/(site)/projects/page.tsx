import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProjectCard } from "@/components/site/project-card";
import { getPublicProjects, parseCategory, PROJECT_CATEGORIES } from "@/server/public-projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "AI engineering and data analytics projects by Ahmed Khaled.",
};

type SearchParams = Promise<{ category?: string | string[] }>;

async function ProjectsList({ searchParams }: { searchParams: SearchParams }) {
  const category = parseCategory((await searchParams).category);
  const projects = await getPublicProjects(category);
  const tabs = [{ value: undefined, label: "All" }, ...PROJECT_CATEGORIES];

  return (
    <>
      <nav aria-label="Project categories" className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = tab.value === category;
          return (
            <Link
              key={tab.label}
              href={tab.value ? `/projects?category=${tab.value}` : "/projects"}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-4 py-1.5 text-sm ${
                active ? "border-lantern-400 text-lantern-400" : "border-white-50/15 text-muted-foreground"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {projects.length === 0 ? (
        <p className="text-muted-foreground">No projects here yet.</p>
      ) : (
        <ul aria-label="Projects" className="grid gap-5 sm:grid-cols-2">
          {projects.map((p) => (
            <li key={p.id}>
              <ProjectCard project={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <h1 className="font-serif text-4xl text-white-50">Projects</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading projects…</p>}>
        <ProjectsList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import type { ProjectListItem } from "@/server/projects";

export const STATUS_LABEL = { completed: "Completed", in_progress: "In progress", archived: "Archived" } as const;

export function ProjectCard({ project }: { project: ProjectListItem }) {
  return (
    <article className="relative flex h-full flex-col gap-3 rounded-xl border border-white-50/10 bg-night-900 p-5 transition-colors focus-within:border-lantern-400 hover:border-lantern-400/60">
      {project.coverUrl && (
        <Image
          src={project.coverUrl}
          alt=""
          width={800}
          height={450}
          unoptimized
          sizes="(min-width: 640px) 50vw, 100vw"
          className="aspect-video w-full rounded-lg object-cover"
        />
      )}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{STATUS_LABEL[project.status]}</span>
        {project.featured && <span aria-label="Featured">★</span>}
      </div>
      <h2 className="font-serif text-xl text-white-50">
        <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
          {project.title}
        </Link>
      </h2>
      {project.summary && <p className="text-sm text-muted-foreground">{project.summary}</p>}
      {project.technologies.length > 0 && (
        <ul aria-label="Technologies" className="mt-auto flex flex-wrap gap-1.5">
          {project.technologies.map((t) => (
            <li key={t} className="rounded-full bg-night-800 px-2 py-0.5 text-xs">
              {t}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

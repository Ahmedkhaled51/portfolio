import type { Metadata } from "next";
import { slugParams } from "@/lib/static-params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MetricTile } from "@/components/site/metric-tile";
import { STATUS_LABEL } from "@/components/site/project-card";
import { getPublicProject, getPublicProjects } from "@/server/public-projects";

type Params = Promise<{ slug: string }>;

/** Deliberately blocking: the 404 for drafts/unknown slugs must be decided before streaming. Data is cached. */
export const instant = false;

/**
 * Published slugs are prerendered; others render on request. Awaiting params at the top
 * level (allowed because of generateStaticParams) means notFound() runs before streaming,
 * so a draft or unknown slug gets a real 404 status.
 */
export function generateStaticParams() {
  return slugParams(() => getPublicProjects());
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const project = await getPublicProject((await params).slug);
  if (!project) return { title: "Not found" };
  return { title: project.title, description: project.summary || undefined };
}

function Section({ title, text }: { title: string; text: string | null }) {
  if (!text?.trim()) return null;
  return (
    <section className="space-y-2">
      <h2 className="font-serif text-2xl text-white-50">{title}</h2>
      <p className="whitespace-pre-line leading-relaxed text-white-50/85">{text}</p>
    </section>
  );
}

/** Metric tiles grouped by their context line (e.g. one group per dataset). */
function groupMetrics(metrics: { label: string; value: string; context: string }[]) {
  const groups = new Map<string, typeof metrics>();
  for (const m of metrics) groups.set(m.context, [...(groups.get(m.context) ?? []), m]);
  return [...groups];
}

export default async function ProjectPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [project, all] = await Promise.all([getPublicProject(slug), getPublicProjects()]);
  if (!project) notFound();
  const index = all.findIndex((p) => p.slug === slug);
  const next = all.length > 1 ? all[(index + 1) % all.length] : null;

  const facts = [
    STATUS_LABEL[project.status],
    project.role,
    project.teamSize ? `Team of ${project.teamSize}` : null,
    project.year,
  ].filter(Boolean);

  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-12">
      <header className="space-y-4">
        <Link href="/projects" className="text-sm text-muted-foreground hover:text-white-50">
          ← All projects
        </Link>
        <h1 className="font-serif text-4xl text-white-50">{project.title}</h1>
        {project.summary && <p className="text-lg text-muted-foreground">{project.summary}</p>}
        <p className="text-sm text-muted-foreground">{facts.join(" · ")}</p>
        <div className="flex flex-wrap gap-2 text-sm">
          {project.technologies.map((t) => (
            <span key={t} className="rounded-full bg-night-800 px-2.5 py-0.5 text-xs text-mist-100">
              {t}
            </span>
          ))}
        </div>
        <div className="flex gap-4 text-sm">
          {project.githubUrl && (
            <a href={project.githubUrl} target="_blank" rel="noreferrer" className="text-lantern-400 underline underline-offset-4">
              GitHub
            </a>
          )}
          {project.demoUrl && (
            <a href={project.demoUrl} target="_blank" rel="noreferrer" className="text-lantern-400 underline underline-offset-4">
              Demo
            </a>
          )}
        </div>
      </header>

      {project.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
        <img src={project.coverUrl} alt="" className="aspect-video w-full rounded-2xl object-cover shadow-2xl" />
      )}

      <Section title="Problem" text={project.problem} />
      <Section title="Motivation" text={project.motivation} />
      <Section title="Solution" text={project.solution} />
      {(project.architecture.trim() || project.architectureImageUrl) && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl text-white-50">Architecture</h2>
          {project.architectureImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
            <img src={project.architectureImageUrl} alt={`Architecture of ${project.title}`} className="w-full rounded-xl border border-white-50/10 bg-white-50" />
          )}
          {project.architecture.trim() && <p className="whitespace-pre-line leading-relaxed text-white-50/85">{project.architecture}</p>}
        </section>
      )}

      <Section title="My contribution" text={project.contribution} />

      {(project.results.trim() || project.metrics.length > 0) && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl text-white-50">Results</h2>
          {project.results.trim() && <p className="whitespace-pre-line text-white-50/85">{project.results}</p>}
          {groupMetrics(project.metrics).map(([context, list]) => (
            <div key={context} className="space-y-2">
              {context && <p className="text-sm text-mist-100/70">{context}</p>}
              <ul aria-label={context ? `Metrics: ${context}` : "Metrics"} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {list.map((m, i) => (
                  <MetricTile key={`${i}-${m.label}`} label={m.label} value={m.value} context="" />
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <Section title="What I'd do differently" text={project.lesson} />

      {project.gallery.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl text-white-50">Gallery</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {project.gallery.map((g) => (
              <li key={g.url}>
                <figure className="space-y-1">
                  <a href={g.url} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL */}
                    <img src={g.url} alt={g.alt} loading="lazy" className="w-full rounded-lg object-cover transition hover:opacity-90" />
                  </a>
                  {g.caption && <figcaption className="text-xs text-mist-100/70">{g.caption}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      {next && (
        <nav aria-label="Next project" className="border-t border-white-50/10 pt-8">
          <Link href={`/projects/${next.slug}`} className="group block">
            <span className="text-sm text-mist-100/70">Next project</span>
            <span className="block font-serif text-2xl text-white-50 group-hover:text-lantern-400">{next.title} →</span>
          </Link>
        </nav>
      )}
    </main>
  );
}

import Link from "next/link";
import { ContactForm } from "@/components/site/contact-form";
import { STATUS_LABEL } from "@/components/site/project-card";
import { HeroScroll } from "@/components/site/hero-scroll";
import { RoomHero } from "@/components/site/room-hero";
import { parseExtraPayload } from "@/lib/validation/extras";
import { getPublicChapters } from "@/server/public-chapters";
import { getPublicProjects } from "@/server/public-projects";
import {
  getPublicExtras,
  getPublicMediaUrl,
  getPublicProfile,
  getPublicSettings,
} from "@/server/public-site";
import { JourneyMap } from "@/components/site/journey-map";
import type { ChapterListItem } from "@/server/chapters";

/** Spec §7: one continuous scroll — hero → journey → featured projects → "Let's grab a coffee". */
export default async function HomePage() {
  const [profile, settings, chapters, projects, snippets, learningRows] =
    await Promise.all([
      getPublicProfile(),
      getPublicSettings(),
      getPublicChapters(),
      getPublicProjects(),
      getPublicExtras("snippet"),
      getPublicExtras("learning"),
    ]);
  const snippetParsed = snippets[0]
    ? parseExtraPayload("snippet", snippets[0].payload)
    : null;
  const snippet = snippetParsed?.success
    ? { title: snippetParsed.data.title, code: snippetParsed.data.code }
    : null;
  const mapUrl = await getPublicMediaUrl(settings.journey.mapImageId);
  const learning = learningRows.flatMap((r) => {
    const parsed = parseExtraPayload("learning", r.payload);
    return parsed.success ? [parsed.data.topic] : [];
  });
  // Only the projects Ahmed marks as featured (FRAUDX, Mini-RAG, …); if none are marked, the first three.
  const marked = projects.filter((p) => p.featured);
  const featured = marked.length ? marked.slice(0, 4) : projects.slice(0, 3);

  return (
    <main>
      <HeroScroll
        words={
          <>
            <h1
              id="hero-title"
              className="font-serif text-5xl leading-[1.05] text-white-50 sm:text-7xl"
            >
              Better than <br />I was yesterday.
            </h1>
            <p className="mt-5 text-lg text-mist-100 sm:text-xl">
              {profile.name || "Ahmed Khaled"} ·{" "}
              <span className="italic text-lantern-400">
                {profile.headline || "Junior AI Engineer"}
              </span>
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {chapters.length > 0 && (
                <a
                  href="#journey"
                  className="rounded-full bg-lantern-400 px-6 py-3 font-medium text-night-950 transition hover:brightness-110"
                >
                  Start the journey
                </a>
              )}
              <Link
                href="/projects"
                className="rounded-full border border-white-50/30 bg-night-950/40 px-6 py-3 text-white-50 backdrop-blur-sm transition hover:border-lantern-400 hover:text-lantern-400"
              >
                View projects
              </Link>
              {profile.cv && (
                <a
                  href="/cv"
                  className="rounded-full px-6 py-3 text-mist-100 underline-offset-4 hover:text-lantern-400 hover:underline"
                >
                  CV ↓
                </a>
              )}
            </div>
          </>
        }
        room={
          <RoomHero
            labels={settings.hotspots.labels}
            hasJourney={chapters.length > 0}
            snippet={snippet}
            learning={learning}
          />
        }
      />
      {chapters.length > 0 && <Journey chapters={chapters} mapUrl={mapUrl} />}
      <FeaturedProjects projects={featured} />
      <Coffee email={profile.contactEmail} links={profile.socialLinks} />
    </main>
  );
}

function kicker(c: ChapterListItem, index: number) {
  const label =
    c.slug === "prologue"
      ? "Prologue"
      : c.slug === "epilogue"
        ? "Epilogue"
        : `Chapter ${index}`;
  return [label, c.yearLabel].filter(Boolean).join(" · ");
}

function Journey({
  chapters,
  mapUrl,
}: {
  chapters: ChapterListItem[];
  mapUrl: string | null;
}) {
  const offset = chapters[0]?.slug === "prologue" ? 0 : 1;
  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      className="scroll-mt-16 border-t border-white-50/10 bg-night-950"
    >
      <div className="mx-auto max-w-6xl px-6 pt-20">
        <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">
          The journey
        </p>
        <h2
          id="journey-title"
          className="mt-2 font-serif text-4xl text-white-50"
        >
          How I got here, one lantern at a time
        </h2>
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* The map stays in view while the pages turn (wide screens only). */}
        <div className="hidden lg:block">
          <div className="sticky top-24">
            <JourneyMap count={chapters.length} mapUrl={mapUrl} />
          </div>
        </div>
        <ol className="relative space-y-[28vh] pb-[20vh]">
          {chapters.map((c, i) => (
            <li key={c.id} data-chapter-index={i} className="book-page">
              <article className="rounded-2xl bg-paper-50 p-8 text-ink-900 shadow-xl sm:p-10">
                <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-ink-900/60">
                  <span
                    aria-hidden
                    className="lantern-dot inline-block size-2.5 rounded-full bg-lantern-400"
                  />
                  {kicker(c, i + offset)}
                </p>
                <h3 className="mt-2 font-serif text-3xl">{c.title}</h3>
                {c.illustrationUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
                  <img
                    src={c.illustrationUrl}
                    alt=""
                    loading="lazy"
                    className="mt-5 w-full rounded-xl shadow-md"
                  />
                )}
                {c.summary && (
                  <div className="mt-4 space-y-3 font-serif text-[17px] leading-relaxed">
                    {c.summary.split(/\n\s*\n/).map((p, j) => (
                      <p key={j}>{p}</p>
                    ))}
                  </div>
                )}
                <Link
                  href={`/journey/${c.slug}`}
                  className="mt-5 inline-block font-medium text-ink-900 underline decoration-lantern-400 decoration-2 underline-offset-4"
                >
                  Read more →
                </Link>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function FeaturedProjects({
  projects,
}: {
  projects: Awaited<ReturnType<typeof getPublicProjects>>;
}) {
  if (projects.length === 0) return null;
  return (
    <section aria-labelledby="work-title" className="bg-night-950">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">
          Selected work
        </p>
        <h2 id="work-title" className="mt-2 font-serif text-4xl text-white-50">
          Things I&apos;ve built
        </h2>
        <ul aria-label="Featured projects" className="mt-14 space-y-24">
          {projects.map((p, i) => (
            <li key={p.id} className="reveal">
              <article className="relative grid items-center gap-8 md:grid-cols-2 md:gap-14">
                <div className={i % 2 ? "md:order-2" : ""}>
                  {p.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
                    <img
                      src={p.coverUrl}
                      alt=""
                      loading="lazy"
                      className="aspect-[4/3] w-full rounded-2xl bg-paper-50 object-contain shadow-[0_30px_60px_-25px_#000] ring-1 ring-white-50/10"
                    />
                  ) : (
                    <div
                      aria-hidden
                      className="flex aspect-[4/3] w-full items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#ffc37a33,transparent_60%),#151c4a] font-serif text-5xl text-white-50/80 shadow-[0_30px_60px_-25px_#000] ring-1 ring-white-50/10"
                    >
                      {p.title}
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium uppercase tracking-wider text-lantern-400">
                    {STATUS_LABEL[p.status]}
                  </p>
                  <h3 className="mt-2 font-serif text-3xl text-white-50">
                    <Link
                      href={`/projects/${p.slug}`}
                      className="after:absolute after:inset-0 hover:text-lantern-400 focus-visible:outline-none"
                    >
                      {p.title}
                    </Link>
                  </h3>
                  {p.summary && (
                    <p className="mt-4 text-lg leading-relaxed text-mist-100">
                      {p.summary}
                    </p>
                  )}
                  {p.technologies.length > 0 && (
                    <ul
                      aria-label="Technologies"
                      className="mt-5 flex flex-wrap gap-2"
                    >
                      {p.technologies.map((t) => (
                        <li
                          key={t}
                          className="rounded-full bg-night-800 px-3 py-1 text-sm text-mist-100"
                        >
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-6 font-medium text-white-50 underline decoration-lantern-400 decoration-2 underline-offset-4">
                    See the project →
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <p className="mt-20 text-center">
          <Link
            href="/projects"
            className="text-mist-100 underline-offset-4 hover:text-lantern-400 hover:underline"
          >
            All projects →
          </Link>
        </p>
      </div>
    </section>
  );
}

function Coffee({
  email,
  links,
}: {
  email: string;
  links: { label: string; url: string }[];
}) {
  return (
    <section
      id="contact"
      aria-labelledby="coffee-title"
      className="relative isolate scroll-mt-16 overflow-hidden border-t border-white-50/10"
    >
      <div
        aria-hidden
        className="lantern-glow absolute left-1/2 top-0 -z-10 size-96 -translate-x-1/2 rounded-full bg-lantern-400/10 blur-3xl"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">
            The next chapter
          </p>
          <h2 id="coffee-title" className="font-serif text-4xl text-white-50">
            Let&apos;s grab a coffee ☕
          </h2>
          <p className="text-mist-100">
            The next chapter could be written with your team. I&apos;m in Cairo
            (UTC+2) and open to remote roles.
          </p>
          <ul className="space-y-1 text-mist-100">
            {email && (
              <li>
                <a href={`mailto:${email}`} className="hover:text-lantern-400">
                  {email}
                </a>
              </li>
            )}
            {links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-lantern-400"
                >
                  {l.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

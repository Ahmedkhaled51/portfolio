import type { Metadata } from "next";
import Link from "next/link";
import { EXPERIENCE_TYPES } from "@/lib/validation/experience";
import type { ExperienceItem } from "@/server/experience";
import { getPublicExperience, getPublicPhotos, getPublicProfile, getPublicSkills } from "@/server/public-site";

export const metadata: Metadata = {
  title: "About",
  description: "Ahmed Khaled, Junior AI Engineer: story, experience, achievements and skills backed by projects.",
};

const fmt = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const month = (d: string | null) => (d ? fmt.format(new Date(`${d}T00:00:00Z`)) : null);

function period(i: ExperienceItem) {
  const start = month(i.startDate);
  if (!start) return null;
  const end = month(i.endDate);
  if (end) return end === start ? start : `${start} – ${end}`;
  // Awards and certificates happen on a date; only roles and studies can be ongoing.
  return i.type === "achievement" || i.type === "certification" ? start : `${start} – Present`;
}

export default async function AboutPage() {
  const [profile, experience, skills, photos] = await Promise.all([
    getPublicProfile(),
    getPublicExperience(),
    getPublicSkills(),
    getPublicPhotos(),
  ]);
  const paragraphs = profile.about.split(/\n\s*\n/).filter(Boolean);

  return (
    <main className="mx-auto max-w-4xl space-y-16 px-6 py-16">
      <header className="space-y-4">
        <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">About me</p>
        <h1 className="font-serif text-5xl text-white-50">{profile.name || "Ahmed Khaled"}</h1>
        <p className="text-xl italic text-lantern-400">{profile.headline}</p>
      </header>

      {paragraphs.length > 0 && (
        <section aria-labelledby="story" className="space-y-4">
          <h2 id="story" className="font-serif text-3xl text-white-50">
            My story
          </h2>
          <div className="space-y-4 font-serif text-lg leading-relaxed text-mist-100">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {profile.careerGoals && (
            <p className="rounded-xl border-l-4 border-lantern-400 bg-night-900 p-5 text-mist-100">
              <span className="font-medium text-white-50">Where I&apos;m heading: </span>
              {profile.careerGoals}
            </p>
          )}
        </section>
      )}

      {EXPERIENCE_TYPES.filter((t) => experience[t.value].length > 0).map((t) => (
        <section key={t.value} aria-labelledby={`exp-${t.value}`} className="space-y-5">
          <h2 id={`exp-${t.value}`} className="font-serif text-3xl text-white-50">
            {t.label}
          </h2>
          <ol className="relative space-y-6 border-l border-white-50/15 pl-6">
            {experience[t.value].map((i) => (
              <li key={i.id} className="relative">
                <span aria-hidden className="absolute -left-[1.85rem] top-1.5 size-3 rounded-full bg-lantern-400 shadow-[0_0_10px_#ffc37a]" />
                <h3 className="text-lg font-medium text-white-50">{i.title}</h3>
                <p className="text-sm text-mist-100/80">
                  {[i.organization, i.location, period(i)].filter(Boolean).join(" · ")}
                </p>
                {i.description && <p className="mt-1 text-mist-100">{i.description}</p>}
                {i.credentialUrl && (
                  <a href={i.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-lantern-400 underline underline-offset-4">
                    View credential ↗
                  </a>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}

      {skills.length > 0 && (
        <section id="skills" aria-labelledby="skills-title" className="scroll-mt-20 space-y-6">
          <div>
            <h2 id="skills-title" className="font-serif text-3xl text-white-50">
              Skills
            </h2>
            <p className="mt-1 text-mist-100/80">No bars or percentages: each skill links to the projects where I used it.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {skills.map((g) => (
              <section key={g.group} className="rounded-xl border border-white-50/10 bg-night-900 p-5">
                <h3 className="mb-3 font-medium text-lantern-400">{g.group}</h3>
                <ul className="space-y-2">
                  {g.skills.map((s) => (
                    <li key={s.id} className="text-sm">
                      <span className="text-white-50">{s.name}</span>
                      {s.projects.length > 0 && (
                        <span className="text-mist-100/70">
                          {" · "}
                          {s.projects.map((p, i) => (
                            <span key={p.id}>
                              {i > 0 && ", "}
                              <Link href={`/projects/${p.slug}`} className="underline-offset-2 hover:text-lantern-400 hover:underline">
                                {p.title.split(":")[0]}
                              </Link>
                            </span>
                          ))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
      )}

      {photos.length > 0 && (
        <section aria-labelledby="lens" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="lens" className="font-serif text-3xl text-white-50">
                Behind the camera 📷
              </h2>
              <p className="mt-1 text-mist-100/80">Photography is how I unwind. I&apos;d rather take the photo than be in it.</p>
            </div>
            <Link href="/photos" className="text-mist-100 underline-offset-4 hover:text-lantern-400 hover:underline">
              Through my lens →
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.slice(0, 3).map((p) => (
              <li key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL */}
                <img src={p.url} alt={p.alt} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center">
        <Link href="/contact" className="rounded-full bg-lantern-400 px-6 py-3 font-medium text-night-950 hover:brightness-110">
          Let&apos;s grab a coffee ☕
        </Link>
      </p>
    </main>
  );
}

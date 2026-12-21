import type { Metadata } from "next";
import Link from "next/link";
import { getPublicChapters } from "@/server/public-chapters";

export const metadata: Metadata = {
  title: "Journey",
  description: "The story of how Ahmed Khaled found his way into AI engineering, chapter by chapter.",
};

export default async function JourneyPage() {
  const chapters = await getPublicChapters();
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-6 py-16">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">The journey</p>
        <h1 className="font-serif text-5xl text-white-50">My story, one lantern at a time</h1>
      </header>
      {chapters.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white-50/15 p-8 text-center text-mist-100/70">
          The chapters are being written. The first lanterns will be lit soon.
        </p>
      ) : (
        <ol className="relative space-y-4 border-l border-white-50/15 pl-6">
          {chapters.map((c) => (
            <li key={c.id} className="relative">
              <span aria-hidden className="lantern-dot absolute -left-[1.95rem] top-2 size-3.5 rounded-full bg-lantern-400" />
              <Link href={`/journey/${c.slug}`} className="group block rounded-xl p-3 hover:bg-night-900">
                {c.yearLabel && <span className="text-sm text-mist-100/70">{c.yearLabel}</span>}
                <span className="block font-serif text-2xl text-white-50 group-hover:text-lantern-400">{c.title}</span>
                {c.summary && <span className="mt-1 line-clamp-2 block text-mist-100/80">{c.summary}</span>}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}

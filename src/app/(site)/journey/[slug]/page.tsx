import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { renderRichText } from "@/lib/rich-text/render";
import { slugParams } from "@/lib/static-params";
import { getPublicChapter, getPublicChapters } from "@/server/public-chapters";

type Params = Promise<{ slug: string }>;

/** Blocking on purpose: a draft chapter must get a real 404 (decided before streaming). */
export const instant = false;

export function generateStaticParams() {
  return slugParams(() => getPublicChapters());
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const chapter = await getPublicChapter((await params).slug);
  if (!chapter) return { title: "Not found" };
  return { title: chapter.title, description: chapter.summary || undefined };
}

export default async function ChapterPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [chapter, all] = await Promise.all([getPublicChapter(slug), getPublicChapters()]);
  if (!chapter) notFound();
  const i = all.findIndex((c) => c.slug === slug);
  const prev = i > 0 ? all[i - 1] : null;
  const next = i >= 0 && i < all.length - 1 ? all[i + 1] : null;

  return (
    <main className="px-4 py-12">
      <article className="mx-auto max-w-2xl rounded-2xl bg-paper-50 px-6 py-10 text-ink-900 shadow-2xl sm:px-12">
        <Link href="/journey" className="text-sm text-ink-900/60 hover:text-ink-900">
          ← The journey
        </Link>
        {chapter.yearLabel && <p className="mt-6 text-sm font-medium uppercase tracking-wider text-ink-900/60">{chapter.yearLabel}</p>}
        <h1 className="mt-2 font-serif text-4xl">{chapter.title}</h1>
        {chapter.illustrationUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
          <img src={chapter.illustrationUrl} alt={chapter.illustrationAlt ?? ""} className="mt-6 w-full rounded-xl" />
        )}
        <div className="prose-chapter mt-6 space-y-4 font-serif text-[18px] leading-[1.7]">{renderRichText(chapter.body)}</div>
        <nav aria-label="Chapters" className="mt-10 flex justify-between gap-4 border-t border-ink-900/15 pt-6 text-sm">
          {prev ? <Link href={`/journey/${prev.slug}`}>← {prev.title}</Link> : <span />}
          {next ? <Link href={`/journey/${next.slug}`}>{next.title} →</Link> : <Link href="/contact">Let&apos;s grab a coffee →</Link>}
        </nav>
      </article>
    </main>
  );
}

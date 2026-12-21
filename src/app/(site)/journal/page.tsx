import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { POST_CATEGORIES, type PostCategory } from "@/lib/validation/post";
import { getPublicPosts } from "@/server/public-posts";

export const metadata: Metadata = {
  title: "Journal",
  description: "Learning notes, experiments and reflections from Ahmed Khaled's way into AI engineering.",
};

type SearchParams = Promise<{ category?: string | string[] }>;
const dateFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Cairo" });

async function Posts({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).category;
  const category = POST_CATEGORIES.find((c) => c.value === raw)?.value as PostCategory | undefined;
  const posts = await getPublicPosts({ category });
  const label = (c: PostCategory) => POST_CATEGORIES.find((x) => x.value === c)?.label ?? c;
  return (
    <>
      <nav aria-label="Journal categories" className="flex flex-wrap gap-2">
        {[{ value: undefined, label: "All" }, ...POST_CATEGORIES].map((tab) => {
          const active = tab.value === category;
          return (
            <Link
              key={tab.label}
              href={tab.value ? `/journal?category=${tab.value}` : "/journal"}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-4 py-1.5 text-sm ${active ? "border-lantern-400 text-lantern-400" : "border-white-50/15 text-muted-foreground"}`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {posts.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white-50/15 p-8 text-center text-mist-100/70">
          The first entries are on their way. Check back soon.
        </p>
      ) : (
        <ul aria-label="Posts" className="grid gap-5 sm:grid-cols-2">
          {posts.map((p) => (
            <li key={p.id}>
              <article className="relative flex h-full flex-col gap-3 rounded-xl border border-white-50/10 bg-night-900 p-5 transition-colors hover:border-lantern-400/60">
                {p.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
                  <img src={p.coverUrl} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />
                )}
                <p className="text-xs text-mist-100/70">
                  {label(p.category)} · {p.publishedAt ? dateFmt.format(p.publishedAt) : ""} · {p.readingMinutes} min read
                </p>
                <h2 className="font-serif text-xl text-white-50">
                  <Link href={`/journal/${p.slug}`} className="after:absolute after:inset-0">
                    {p.title}
                  </Link>
                </h2>
                {p.excerpt && <p className="text-sm text-mist-100/80">{p.excerpt}</p>}
                {p.tags.length > 0 && (
                  <ul aria-label="Tags" className="mt-auto flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <li key={t} className="rounded-full bg-night-800 px-2 py-0.5 text-xs">#{t}</li>
                    ))}
                  </ul>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function JournalPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <h1 className="font-serif text-4xl text-white-50">Journal</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading posts…</p>}>
        <Posts searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

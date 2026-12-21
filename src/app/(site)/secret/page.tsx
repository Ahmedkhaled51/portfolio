import type { Metadata } from "next";
import { getPublicExtras } from "@/server/public-site";

export const metadata: Metadata = { title: "Secret Journal", robots: { index: false, follow: false } };

const str = (v: unknown) => (typeof v === "string" ? v : "");

export default async function SecretPage() {
  const [journal, watchlist, learning] = await Promise.all([
    getPublicExtras("secret_journal"),
    getPublicExtras("watchlist"),
    getPublicExtras("learning"),
  ]);
  return (
    <main className="mx-auto max-w-4xl space-y-12 px-6 py-16">
      <header className="space-y-2 text-center">
        <p className="text-sm text-lantern-400">psst… you found it</p>
        <h1 className="font-serif text-5xl text-white-50">Secret Journal</h1>
        <p className="text-mist-100/80">The small things that don&apos;t fit on a CV.</p>
      </header>

      {journal.length > 0 && (
        <ul className="grid gap-5 sm:grid-cols-2">
          {journal.map((e, i) => (
            <li key={e.id} className={`rounded-xl bg-paper-50 p-6 text-ink-900 shadow-xl ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
              {str(e.payload.sticker) && <span className="text-3xl">{str(e.payload.sticker)}</span>}
              <h2 className="mt-1 font-serif text-xl">{str(e.payload.title)}</h2>
              {str(e.payload.body) && <p className="mt-2 whitespace-pre-line font-serif">{str(e.payload.body)}</p>}
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-8 sm:grid-cols-2">
        {watchlist.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-white-50">To watch</h2>
            <ul className="space-y-1 text-mist-100">
              {watchlist.map((w) => (
                <li key={w.id} className={w.payload.watched ? "text-mist-100/50 line-through" : ""}>
                  {str(w.payload.title)} <span className="text-xs text-mist-100/60">({str(w.payload.format)})</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {learning.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-white-50">Learning right now</h2>
            <ul className="space-y-1 text-mist-100">
              {learning.map((l) => (
                <li key={l.id}>
                  {str(l.payload.url) ? (
                    <a href={str(l.payload.url)} target="_blank" rel="noopener noreferrer" className="hover:text-lantern-400">
                      {str(l.payload.topic)} ↗
                    </a>
                  ) : (
                    str(l.payload.topic)
                  )}
                  {str(l.payload.note) && <span className="text-mist-100/60"> · {str(l.payload.note)}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {journal.length + watchlist.length + learning.length === 0 && (
        <p className="text-center text-mist-100/70">Nothing here yet… come back later. 🌿</p>
      )}
    </main>
  );
}

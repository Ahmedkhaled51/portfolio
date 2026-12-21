import type { Metadata } from "next";
import { getPublicPhotos } from "@/server/public-site";

export const metadata: Metadata = {
  title: "Through my lens",
  description: "Photos by Ahmed Khaled. He prefers being behind the camera.",
};

export default async function PhotosPage() {
  const photos = await getPublicPhotos();
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-6 py-16">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">📷 Behind the camera</p>
        <h1 className="font-serif text-5xl text-white-50">Through my lens</h1>
        <p className="max-w-2xl text-mist-100">
          I&apos;d much rather take the photo than be in it. These are moments and people I love.
        </p>
      </header>
      {photos.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white-50/15 p-8 text-center text-mist-100/70">
          The first photos are still developing. 🎞️
        </p>
      ) : (
        <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {photos.map((p) => (
            <li key={p.id} className="mb-4 break-inside-avoid">
              <figure className="overflow-hidden rounded-xl bg-night-900">
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL */}
                  <img
                    src={p.url}
                    alt={p.alt}
                    width={p.width ?? undefined}
                    height={p.height ?? undefined}
                    loading="lazy"
                    className="h-auto w-full transition duration-500 hover:scale-[1.02]"
                  />
                </a>
                {(p.caption || p.place) && (
                  <figcaption className="px-4 py-3 text-sm text-mist-100">
                    {p.caption}
                    {p.place && <span className="text-mist-100/60">{p.caption ? " · " : ""}{p.place}</span>}
                  </figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

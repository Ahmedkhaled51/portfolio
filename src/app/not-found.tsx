import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative isolate mx-auto flex min-h-[70dvh] max-w-xl flex-col items-center justify-center gap-5 overflow-hidden px-6 text-center">
      <div aria-hidden className="lantern-glow absolute top-1/4 -z-10 size-72 rounded-full bg-lantern-400/15 blur-3xl" />
      <span aria-hidden className="lantern-dot size-4 rounded-full bg-lantern-400" />
      <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">404</p>
      <h1 className="font-serif text-4xl text-white-50">This page isn&apos;t on the map.</h1>
      <p className="text-mist-100/80">Maybe the lantern went out. Let&apos;s head back to somewhere familiar.</p>
      <Link href="/" className="rounded-full bg-lantern-400 px-6 py-2.5 font-medium text-night-950 hover:brightness-110">
        Back home
      </Link>
    </main>
  );
}

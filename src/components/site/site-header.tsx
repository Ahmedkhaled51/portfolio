import Link from "next/link";
import { getPublicProfile, getPublicSettings } from "@/server/public-site";

const NAV = [
  { key: "journey", label: "Journey", href: "/journey" },
  { key: "projects", label: "Projects", href: "/projects" },
  { key: "journal", label: "Journal", href: "/journal" },
  { key: "about", label: "About", href: "/about" },
] as const;

export function AvailabilityPill({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-ok-400/30 bg-ok-400/10 px-3 py-1 text-xs text-ok-400">
      <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-ok-400 motion-reduce:animate-none" />
      {text}
    </span>
  );
}

export async function SiteHeader() {
  const [settings, profile] = await Promise.all([getPublicSettings(), getPublicProfile()]);
  const items = NAV.filter((n) => settings.nav[n.key]);
  const pill = settings.availabilityPill.show && profile.available ? profile.availabilityText || "Open to opportunities" : null;
  const contact = settings.nav.contact && (
    <Link
      href="/contact"
      className="rounded-full bg-lantern-400 px-4 py-1.5 text-sm font-medium text-night-950 transition hover:brightness-110"
    >
      Contact
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white-50/10 bg-night-950/80 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3 text-sm">
        <Link href="/" className="font-serif text-lg text-white-50">
          {profile.name || "Ahmed Khaled"}
        </Link>
        {pill && (
          <span className="hidden lg:inline-flex">
            <AvailabilityPill text={pill} />
          </span>
        )}
        <ul className="ml-auto hidden items-center gap-6 md:flex">
          {items.map((n) => (
            <li key={n.key}>
              <Link href={n.href} className="text-mist-100/80 transition hover:text-white-50">
                {n.label}
              </Link>
            </li>
          ))}
          {contact && <li>{contact}</li>}
        </ul>
        <details className="group relative ml-auto md:hidden">
          <summary className="cursor-pointer list-none rounded-md border border-white-50/15 px-3 py-1.5 text-mist-100 [&::-webkit-details-marker]:hidden">
            Menu
          </summary>
          <ul className="absolute right-0 mt-2 w-48 space-y-1 rounded-lg border border-white-50/10 bg-night-900 p-2 shadow-xl">
            {items.map((n) => (
              <li key={n.key}>
                <Link href={n.href} className="block rounded px-3 py-2 text-mist-100 hover:bg-night-800">
                  {n.label}
                </Link>
              </li>
            ))}
            {settings.nav.contact && (
              <li>
                <Link href="/contact" className="block rounded px-3 py-2 text-lantern-400 hover:bg-night-800">
                  Contact
                </Link>
              </li>
            )}
          </ul>
        </details>
      </nav>
    </header>
  );
}

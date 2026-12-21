import Link from "next/link";
import { CalmToggle } from "./calm-mode";
import { getPublicPhotos, getPublicProfile, getPublicSettings } from "@/server/public-site";

async function currentYear() {
  "use cache";
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const [settings, profile, year, photos] = await Promise.all([getPublicSettings(), getPublicProfile(), currentYear(), getPublicPhotos()]);
  const links = [
    ...(profile.contactEmail ? [{ label: profile.contactEmail, url: `mailto:${profile.contactEmail}` }] : []),
    ...profile.socialLinks,
    ...(profile.cv ? [{ label: "CV", url: "/cv" }] : []),
    ...(photos.length > 0 ? [{ label: "📷 Photos", url: "/photos" }] : []),
  ];
  return (
    <footer className="border-t border-white-50/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-sm text-mist-100/70 sm:flex-row sm:items-center sm:justify-between">
        <ul aria-label="Find me" className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map((l) => (
            <li key={l.url}>
              {l.url.startsWith("/") ? (
                <Link href={l.url} className="hover:text-lantern-400">
                  {l.label}
                </Link>
              ) : (
                <a href={l.url} className="hover:text-lantern-400" rel="noopener noreferrer" target={l.url.startsWith("mailto:") ? undefined : "_blank"}>
                  {l.label}
                </a>
              )}
            </li>
          ))}
          <li>
            <CalmToggle />
          </li>
        </ul>
        <p className="text-xs">
          {settings.footer.text && <span>{settings.footer.text} · </span>}© {year} {profile.name || "Ahmed Khaled"} · Built by Ahmed
        </p>
      </div>
    </footer>
  );
}

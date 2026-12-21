import type { Metadata } from "next";
import type { ReactNode } from "react";
import { env } from "@/env";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getPublicProfile, getPublicSettings } from "@/server/public-site";
import { getMediaItem } from "@/server/media";
import { getDb } from "@/db/client";

/** SEO from Admin → Settings: title template, description and share image. */
export async function generateMetadata(): Promise<Metadata> {
  const [settings, profile] = await Promise.all([getPublicSettings(), getPublicProfile()]);
  const name = profile.name || "Ahmed Khaled";
  const home = `${name} · ${profile.headline || "Junior AI Engineer"}`;
  const image = settings.seo.socialImageId ? await shareImage(settings.seo.socialImageId) : null;
  return {
    metadataBase: new URL(env.BETTER_AUTH_URL),
    title: { default: home, template: settings.seo.titleTemplate },
    description: settings.seo.description,
    openGraph: { type: "website", siteName: name, title: home, description: settings.seo.description, images: image ? [image] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary" },
  };
}

async function shareImage(id: string) {
  "use cache";
  const item = await getMediaItem(getDb(), id);
  return item?.url ?? null;
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-night-950">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-lantern-400 focus:px-3 focus:py-2 focus:text-night-950">
        Skip to content
      </a>
      <SiteHeader />
      <div id="content" className="flex-1">
        {children}
      </div>
      <SiteFooter />
    </div>
  );
}

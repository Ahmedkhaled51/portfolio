import type { MetadataRoute } from "next";
import { env } from "@/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/secret"] },
    sitemap: `${env.BETTER_AUTH_URL.replace(/\/$/, "")}/sitemap.xml`,
  };
}

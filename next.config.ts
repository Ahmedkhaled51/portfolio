import type { NextConfig } from "next";

/**
 * PGlite (local/e2e database) allows one process per data directory, but `next build`
 * prerenders in several worker processes. Against PGlite, build with one worker;
 * production (Neon) keeps the default parallel build.
 */
const usesPglite = (process.env.DATABASE_URL ?? "").startsWith("pglite://");

const nextConfig: NextConfig = {
  ...(usesPglite ? { experimental: { cpus: 1 } } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite ships WASM/data files that must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

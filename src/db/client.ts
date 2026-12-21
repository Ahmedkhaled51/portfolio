import { Pool } from "@neondatabase/serverless";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { env } from "@/env";
import * as schema from "./schema";

export type Schema = typeof schema;
/** Driver-agnostic Drizzle database (Neon in production, PGlite locally and in tests). */
export type DB = PgDatabase<PgQueryResultHKT, Schema>;

const PGLITE_PREFIX = "pglite://";

/** Creates a Drizzle client for a `postgres://` (Neon) or `pglite://<dir>` URL. */
export function createDb(url: string): DB {
  if (url.startsWith(PGLITE_PREFIX)) {
    const dir = url.slice(PGLITE_PREFIX.length);
    return drizzlePglite(new PGlite(dir), { schema }) as unknown as DB;
  }
  // neon-serverless (WebSocket Pool) supports transactions; neon-http does not.
  return drizzleNeon(new Pool({ connectionString: url }), { schema }) as unknown as DB;
}

const globalForDb = globalThis as unknown as { __db?: DB };

/** Process-wide database client (reused across hot reloads in development). */
export function getDb(): DB {
  globalForDb.__db ??= createDb(env.DATABASE_URL);
  return globalForDb.__db;
}

import { and, eq, ne } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { DB } from "@/db/client";

type Sluggable = PgTable & { id: PgColumn; slug: PgColumn };

/** `base`, or `base-2`, `base-3`… — the first slug no other row in `table` uses. */
export async function uniqueSlugIn(db: DB, table: Sluggable, base: string, excludeId?: string): Promise<string> {
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`;
    const clash = await db
      .select({ id: table.id })
      .from(table)
      .where(excludeId ? and(eq(table.slug, candidate), ne(table.id, excludeId)) : eq(table.slug, candidate))
      .limit(1);
    if (clash.length === 0) return candidate;
  }
}

import { eq } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { DB } from "@/db/client";

type Orderable = PgTable & { id: PgColumn; order: PgColumn };

/** Sets `order = index` for each id, in one transaction. */
export async function reorder(db: DB, table: Orderable, ids: string[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(table)
        .set({ order: index } as never)
        .where(eq(table.id, id));
    }
  });
}

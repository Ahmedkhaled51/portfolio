/**
 * generateStaticParams helper. Cache Components needs at least one entry, so an empty
 * list becomes a placeholder slug (which simply 404s).
 *
 * In development Next runs generateStaticParams in a separate worker process; with the
 * local PGlite database that would open the same data directory twice (PGlite allows one
 * process), so dev skips the database and renders every slug on demand.
 */
export async function slugParams(load: () => Promise<{ slug: string }[]>): Promise<{ slug: string }[]> {
  const placeholder = [{ slug: "__none__" }];
  if (process.env.NODE_ENV === "development") return placeholder;
  const rows = await load();
  return rows.length > 0 ? rows.map((r) => ({ slug: r.slug })) : placeholder;
}

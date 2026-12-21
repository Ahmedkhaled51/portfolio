import { Suspense } from "react";
import { ExtrasEditor } from "@/components/admin/extras-editor";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { listExtras, listPhotos } from "@/server/extras";

export const metadata = { title: "Extras" };

async function Content() {
  await guardAdminPage();
  const db = getDb();
  const [secretJournal, watchlist, learning, snippet, photo, photos] = await Promise.all([
    listExtras(db, "secret_journal"),
    listExtras(db, "watchlist"),
    listExtras(db, "learning"),
    listExtras(db, "snippet"),
    listExtras(db, "photo"),
    listPhotos(db),
  ]);
  return <ExtrasEditor data={{ secret_journal: secretJournal, watchlist, learning, snippet, photo }} photos={photos} />;
}

export default function ExtrasPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Extras</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">
        The small personal corners of the site: the Secret Journal, the watchlist, what you&apos;re learning now, and the star-code snippet, and your photos.
      </p>
      <Suspense fallback={<p>Loading…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

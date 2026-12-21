import { Suspense } from "react";
import { ChapterForm } from "@/components/admin/chapter-form";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getJourneyMapImageId } from "@/server/chapters";
import { getMediaItem } from "@/server/media";

export const metadata = { title: "New chapter" };

async function NewChapter() {
  await guardAdminPage();
  const db = getDb();
  const mapId = await getJourneyMapImageId(db);
  const map = mapId ? await getMediaItem(db, mapId) : null;
  return <ChapterForm id={null} mapImageUrl={map?.url ?? null} />;
}

export default function NewChapterPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">New chapter</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <NewChapter />
      </Suspense>
    </div>
  );
}

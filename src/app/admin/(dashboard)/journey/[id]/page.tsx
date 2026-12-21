import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChapterActionsBar } from "@/components/admin/chapter-admin";
import { ChapterForm } from "@/components/admin/chapter-form";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getChapterForEdit, getJourneyMapImageId } from "@/server/chapters";
import { getMediaItem } from "@/server/media";

export const metadata = { title: "Edit chapter" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function EditChapter({ params }: { params: Promise<{ id: string }> }) {
  await guardAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = getDb();
  const chapter = await getChapterForEdit(db, id);
  if (!chapter) notFound();
  const { id: chapterId, slug: _slug, publishState, ...values } = chapter;
  const mapId = await getJourneyMapImageId(db);
  const [map, illustration] = await Promise.all([
    mapId ? getMediaItem(db, mapId) : null,
    values.illustrationId ? getMediaItem(db, values.illustrationId) : null,
  ]);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">{chapter.title}</h1>
      <ChapterActionsBar id={chapterId} title={chapter.title} publishState={publishState} />
      <ChapterForm
        key={chapterId}
        id={chapterId}
        initial={values}
        initialIllustration={illustration}
        mapImageUrl={map?.url ?? null}
        publishState={publishState}
      />
    </div>
  );
}

export default function EditChapterPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p>Loading chapter…</p>}>
      <EditChapter params={params} />
    </Suspense>
  );
}

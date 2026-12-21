import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectActionsBar } from "@/components/admin/project-actions-bar";
import { ProjectForm } from "@/components/admin/project-form";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getMediaItem } from "@/server/media";
import { getProjectForEdit } from "@/server/projects";

export const metadata = { title: "Edit project" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function EditProject({ params }: { params: Promise<{ id: string }> }) {
  await guardAdminPage();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const project = await getProjectForEdit(getDb(), id);
  if (!project) notFound();
  const { id: projectId, slug, publishState, ...values } = project;
  const db = getDb();
  const item = (mediaId: string | null) => (mediaId ? getMediaItem(db, mediaId) : Promise.resolve(null));
  const [cover, architecture, galleryItems] = await Promise.all([
    item(values.coverId),
    item(values.architectureImageId),
    Promise.all(values.gallery.map((g) => item(g.mediaId))),
  ]);
  const gallery = values.gallery.flatMap((g, i) => {
    const found = galleryItems[i];
    return found ? [{ item: found, caption: g.caption }] : [];
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">{project.title}</h1>
      <ProjectActionsBar id={projectId} title={project.title} slug={slug} publishState={publishState} />
      <ProjectForm
        key={projectId}
        id={projectId}
        initial={values}
        initialMedia={{ cover, architecture, gallery }}
        publishState={publishState}
      />
    </div>
  );
}

export default function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p>Loading project…</p>}>
      <EditProject params={params} />
    </Suspense>
  );
}

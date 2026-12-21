import { Suspense } from "react";
import { MediaLibrary } from "@/components/admin/media-library";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getMediaStorage, listMedia } from "@/server/media";

export const metadata = { title: "Media" };

async function MediaContent() {
  await guardAdminPage();
  if (!getMediaStorage().configured) {
    return (
      <p role="status" className="rounded-md border border-lantern-400/40 bg-lantern-400/10 p-4 text-sm">
        Cloudinary isn&apos;t set up yet. Add <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code> and{" "}
        <code>CLOUDINARY_API_SECRET</code> to the environment, then reload this page.
      </p>
    );
  }
  return <MediaLibrary initial={await listMedia(getDb())} />;
}

export default function MediaPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Media</h1>
      <Suspense fallback={<p>Loading media…</p>}>
        <MediaContent />
      </Suspense>
    </div>
  );
}

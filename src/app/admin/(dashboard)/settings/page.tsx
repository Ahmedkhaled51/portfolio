import { Suspense } from "react";
import { SettingsForm } from "@/components/admin/settings-form";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getMediaItem } from "@/server/media";
import { getSettings } from "@/server/settings";

export const metadata = { title: "Settings" };

async function Content() {
  await guardAdminPage();
  const db = getDb();
  const settings = await getSettings(db);
  const [socialImage, mapImage] = await Promise.all([
    settings.seo.socialImageId ? getMediaItem(db, settings.seo.socialImageId) : null,
    settings.journey.mapImageId ? getMediaItem(db, settings.journey.mapImageId) : null,
  ]);
  return <SettingsForm initial={settings} initialSocialImage={socialImage} initialMapImage={mapImage} />;
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Settings</h1>
      <Suspense fallback={<p>Loading settings…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

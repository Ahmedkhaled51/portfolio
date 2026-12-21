import { Suspense } from "react";
import { ExperienceAdmin } from "@/components/admin/experience-admin";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { listExperience } from "@/server/experience";

export const metadata = { title: "Experience" };

async function Content() {
  await guardAdminPage();
  return <ExperienceAdmin groups={await listExperience(getDb())} />;
}

export default function ExperiencePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Experience</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

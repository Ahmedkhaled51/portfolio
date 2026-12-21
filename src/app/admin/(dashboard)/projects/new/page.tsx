import { Suspense } from "react";
import { ProjectForm } from "@/components/admin/project-form";
import { guardAdminPage } from "@/server/admin-guard";

export const metadata = { title: "New project" };

async function NewProject() {
  await guardAdminPage();
  return <ProjectForm id={null} />;
}

export default function NewProjectPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">New project</h1>
      <p className="text-sm text-muted-foreground">New projects are saved as drafts. Publish when ready.</p>
      <Suspense fallback={<p>Loading…</p>}>
        <NewProject />
      </Suspense>
    </div>
  );
}

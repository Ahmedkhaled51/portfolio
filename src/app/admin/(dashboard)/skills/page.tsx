import { Suspense } from "react";
import { SkillsEditor } from "@/components/admin/skills-editor";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { listProjectsAdmin } from "@/server/projects";
import { listSkills } from "@/server/skills";

export const metadata = { title: "Skills" };

async function Content() {
  await guardAdminPage();
  const db = getDb();
  const [groups, projects] = await Promise.all([listSkills(db), listProjectsAdmin(db)]);
  return <SkillsEditor groups={groups} projects={projects.map((p) => ({ id: p.id, title: p.title }))} />;
}

export default function SkillsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Skills</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">Grouped by area. Each skill links to the projects that prove it.</p>
      <Suspense fallback={<p>Loading…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}

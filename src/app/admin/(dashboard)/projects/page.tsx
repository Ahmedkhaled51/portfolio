import Link from "next/link";
import { Suspense } from "react";
import { ProjectOrder } from "@/components/admin/project-order";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { listProjectsAdmin } from "@/server/projects";

export const metadata = { title: "Projects" };

const CATEGORY = {
  ai_engineering: "AI Engineering",
  data_analytics: "Data & Analytics",
} as const;
const STATUS = {
  completed: "Completed",
  in_progress: "In progress",
  archived: "Archived",
} as const;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Africa/Cairo",
});

async function ProjectTable() {
  await guardAdminPage();
  const rows = await listProjectsAdmin(getDb());
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No projects yet. Create your first one.
      </p>
    );
  }
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Visibility</TableHead>
            <TableHead>Featured</TableHead>
            <TableHead>Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <Link
                  href={`/admin/projects/${p.id}`}
                  className="font-medium text-white-50 hover:underline"
                >
                  {p.title}
                </Link>
              </TableCell>
              <TableCell>{CATEGORY[p.category]}</TableCell>
              <TableCell>{STATUS[p.status]}</TableCell>
              <TableCell>
                <Badge
                  variant={
                    p.publishState === "published" ? "default" : "secondary"
                  }
                >
                  {p.publishState === "published" ? "Published" : "Draft"}
                </Badge>
              </TableCell>
              <TableCell>{p.featured ? "★" : ""}</TableCell>
              <TableCell>{dateFormat.format(p.updatedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <section aria-labelledby="order-heading" className="max-w-xl space-y-2">
        <h2 id="order-heading" className="text-lg font-semibold text-white-50">
          Order on the site
        </h2>
        <p className="text-sm text-muted-foreground">
          Drag, or focus a handle and use Space then the arrow keys. Featured
          projects always come first.
        </p>
        <ProjectOrder projects={rows} />
      </section>
    </>
  );
}

export default function AdminProjectsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white-50">Projects</h1>
        <Button asChild>
          <Link href="/admin/projects/new">New project</Link>
        </Button>
      </div>
      <Suspense fallback={<p>Loading projects…</p>}>
        <ProjectTable />
      </Suspense>
    </div>
  );
}

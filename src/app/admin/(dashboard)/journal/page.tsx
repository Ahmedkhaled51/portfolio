import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db/client";
import { POST_CATEGORIES } from "@/lib/validation/post";
import { guardAdminPage } from "@/server/admin-guard";
import { listPostsAdmin, type PostStatus } from "@/server/posts";

export const metadata = { title: "Journal" };

const STATUS_LABEL: Record<PostStatus, string> = { draft: "Draft", scheduled: "Scheduled", published: "Published" };
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Cairo" });

async function PostTable() {
  await guardAdminPage();
  const rows = await listPostsAdmin(getDb());
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No posts yet. Write your first one.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Publish date</TableHead>
          <TableHead>Updated</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((p) => (
          <TableRow key={p.id}>
            <TableCell>
              <Link href={`/admin/journal/${p.id}`} className="font-medium text-white-50 hover:underline">
                {p.title}
              </Link>
            </TableCell>
            <TableCell>{POST_CATEGORIES.find((c) => c.value === p.category)?.label}</TableCell>
            <TableCell>
              <Badge variant={p.status === "published" ? "default" : "secondary"}>{STATUS_LABEL[p.status]}</Badge>
            </TableCell>
            <TableCell>{p.status !== "draft" && p.publishedAt ? dateFormat.format(p.publishedAt) : "—"}</TableCell>
            <TableCell>{dateFormat.format(p.updatedAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function AdminJournalPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white-50">Journal</h1>
        <Button asChild>
          <Link href="/admin/journal/new">New post</Link>
        </Button>
      </div>
      <Suspense fallback={<p>Loading posts…</p>}>
        <PostTable />
      </Suspense>
    </div>
  );
}

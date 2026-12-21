import Link from "next/link";
import { Suspense } from "react";
import { ChapterList } from "@/components/admin/chapter-admin";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { listChaptersAdmin } from "@/server/chapters";

export const metadata = { title: "Journey" };

async function Chapters() {
  await guardAdminPage();
  return <ChapterList chapters={await listChaptersAdmin(getDb())} />;
}

export default function AdminJourneyPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white-50">Journey</h1>
        <Button asChild>
          <Link href="/admin/journey/new">New chapter</Link>
        </Button>
      </div>
      <p className="max-w-2xl text-sm text-muted-foreground">
        The chapters of the storybook, in reading order. Drag to reorder, or focus a handle and use Space then the arrow keys.
      </p>
      <Suspense fallback={<p>Loading chapters…</p>}>
        <Chapters />
      </Suspense>
    </div>
  );
}

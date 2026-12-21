"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  deleteChapterAction,
  reorderChaptersAction,
  setChapterPublishedAction,
} from "@/app/admin/(dashboard)/journey/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import type { ChapterListItem } from "@/server/chapters";
import { ConfirmDialog } from "./confirm-dialog";
import { SortableList } from "./sortable-list";

const failMessage = (r: { error: string }) =>
  r.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : "Something went wrong.";

/** Ordered chapter list for /admin/journey (drag or keyboard to reorder). */
export function ChapterList({ chapters }: { chapters: ChapterListItem[] }) {
  async function save(ids: string[]) {
    const result = await reorderChaptersAction(ids);
    if (result.ok) toast.success("Order saved");
    else toast.error(failMessage(result));
  }
  if (chapters.length === 0) return <p className="text-sm text-muted-foreground">No chapters yet.</p>;
  return (
    <SortableList
      items={chapters}
      label="Chapters order"
      itemLabel={(c) => c.title}
      onReorder={save}
      renderItem={(c) => (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link href={`/admin/journey/${c.id}`} className="font-medium text-white-50 hover:underline">
            {c.title}
          </Link>
          {c.yearLabel && <span className="text-muted-foreground">{c.yearLabel}</span>}
          <Badge variant={c.publishState === "published" ? "default" : "secondary"}>
            {c.publishState === "published" ? "Published" : "Draft"}
          </Badge>
          <span className="text-xs text-muted-foreground">{c.lantern ? "Lantern placed" : "No lantern yet"}</span>
        </div>
      )}
    />
  );
}

export function ChapterActionsBar({ id, title, publishState }: { id: string; title: string; publishState: "draft" | "published" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const published = publishState === "published";

  function run(action: () => Promise<ActionResult<void>>, success: string, after?: () => void) {
    start(async () => {
      const result = await action();
      if (!result.ok) return void toast.error(failMessage(result));
      toast.success(success);
      if (after) after();
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant={published ? "default" : "secondary"}>{published ? "Published" : "Draft"}</Badge>
      <Button variant="secondary" disabled={pending} onClick={() => run(() => setChapterPublishedAction(id, !published), published ? "Unpublished" : "Published")}>
        {published ? "Unpublish" : "Publish"}
      </Button>
      <Button variant="destructive" disabled={pending} onClick={() => setConfirm(true)}>
        Delete
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete “${title}”?`}
        description="This removes the chapter and its lantern. It can't be undone."
        confirmLabel="Delete chapter"
        pending={pending}
        onConfirm={() =>
          run(() => deleteChapterAction(id), "Deleted", () => {
            setConfirm(false);
            router.replace("/admin/journey");
          })
        }
      />
    </div>
  );
}

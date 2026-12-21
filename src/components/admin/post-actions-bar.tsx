"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deletePostAction, publishPostAction, unpublishPostAction } from "@/app/admin/(dashboard)/journal/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/action-result";
import type { PostStatus } from "@/server/posts";
import { ConfirmDialog } from "./confirm-dialog";

type Props = { id: string; title: string; slug: string; status: PostStatus; publishedAt: Date | null };

const STATUS_LABEL: Record<PostStatus, string> = { draft: "Draft", scheduled: "Scheduled", published: "Published" };
const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" });

export function PostActionsBar({ id, title, slug, status, publishedAt }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");

  function run(action: () => Promise<ActionResult<void>>, success: string, after?: () => void) {
    start(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : (result.message ?? "Something went wrong."));
        return;
      }
      toast.success(success);
      if (after) after();
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant={status === "published" ? "default" : "secondary"}>{STATUS_LABEL[status]}</Badge>
      {status === "scheduled" && publishedAt && <span className="text-sm text-muted-foreground">for {when.format(publishedAt)} (Cairo)</span>}
      <a href={`/api/preview?type=post&id=${id}`} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
        Preview
      </a>
      {status === "published" && (
        <a href={`/journal/${slug}`} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
          View on site
        </a>
      )}
      {status !== "published" && (
        <Button variant="secondary" disabled={pending} onClick={() => run(() => publishPostAction(id), "Published")}>
          Publish now
        </Button>
      )}
      {status === "draft" && (
        <div className="flex items-center gap-2">
          <Input
            type="datetime-local"
            aria-label="Publish at"
            value={scheduleAt}
            onChange={(e) => setScheduleAt(e.target.value)}
            className="w-auto"
          />
          <Button
            variant="secondary"
            disabled={pending || !scheduleAt}
            onClick={() => run(() => publishPostAction(id, new Date(scheduleAt).toISOString()), "Scheduled")}
          >
            Schedule
          </Button>
        </div>
      )}
      {status !== "draft" && (
        <Button variant="secondary" disabled={pending} onClick={() => run(() => unpublishPostAction(id), "Moved back to drafts")}>
          {status === "scheduled" ? "Cancel schedule" : "Unpublish"}
        </Button>
      )}
      <Button variant="destructive" disabled={pending} onClick={() => setConfirm(true)}>
        Delete
      </Button>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Delete “${title}”?`}
        description="This removes the post. It can't be undone."
        confirmLabel="Delete post"
        pending={pending}
        onConfirm={() =>
          run(() => deletePostAction(id), "Deleted", () => {
            setConfirm(false);
            router.replace("/admin/journal");
          })
        }
      />
    </div>
  );
}

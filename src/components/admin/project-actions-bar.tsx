"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteProjectAction, setPublishStateAction } from "@/app/admin/(dashboard)/projects/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./confirm-dialog";

type Props = { id: string; title: string; slug: string; publishState: "draft" | "published" };

export function ProjectActionsBar({ id, title, slug, publishState }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : "Something went wrong.");
        return;
      }
      toast.success(success);
      if (after) after();
      else router.refresh();
    });
  }

  const published = publishState === "published";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant={published ? "default" : "secondary"}>{published ? "Published" : "Draft"}</Badge>
      {published && (
        <a href={`/projects/${slug}`} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">
          View on site
        </a>
      )}
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          run(() => setPublishStateAction(id, published ? "draft" : "published"), published ? "Unpublished" : "Published")
        }
      >
        {published ? "Unpublish" : "Publish"}
      </Button>
      <Button variant="destructive" disabled={pending} onClick={() => setConfirmOpen(true)}>
        Delete
      </Button>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete “${title}”?`}
        description="This removes the project and its metrics. It can't be undone."
        confirmLabel="Delete project"
        pending={pending}
        onConfirm={() =>
          run(() => deleteProjectAction(id), "Deleted", () => {
            setConfirmOpen(false);
            router.replace("/admin/projects");
          })
        }
      />
    </div>
  );
}

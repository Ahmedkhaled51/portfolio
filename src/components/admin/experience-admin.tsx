"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import {
  deleteExperienceAction,
  reorderExperienceAction,
  saveExperienceAction,
} from "@/app/admin/(dashboard)/experience/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { FieldIssue } from "@/lib/action-result";
import { EXPERIENCE_TYPES, type ExperienceType } from "@/lib/validation/experience";
import type { ExperienceItem } from "@/server/experience";
import { ConfirmDialog } from "./confirm-dialog";
import { SortableList } from "./sortable-list";

const month = (d: string | null) => (d ? d.slice(0, 7) : "");
const fmt = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
const pretty = (d: string | null) => (d ? fmt.format(new Date(`${d}T00:00:00Z`)) : null);

function ExperienceDialog({
  item,
  open,
  onOpenChange,
}: {
  item: ExperienceItem | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const router = useRouter();
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [pending, start] = useTransition();
  const err = (p: string) => issues.find((i) => i.path === p)?.message;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const values = Object.fromEntries(
      ["type", "title", "organization", "location", "startDate", "endDate", "description", "credentialUrl"].map((k) => [k, String(f.get(k) ?? "")]),
    );
    start(async () => {
      const result = await saveExperienceAction(item?.id ?? null, values);
      if (!result.ok) {
        if (result.error === "UNAUTHORIZED") toast.error("Your session expired, please log in again.");
        else if (result.message) toast.error(result.message);
        setIssues(result.issues ?? []);
        return;
      }
      setIssues([]);
      toast.success("Saved");
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>Education, work, internships, training, certifications, achievements or volunteering.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="space-y-1">
            <Label htmlFor="exp-type">Type</Label>
            <select id="exp-type" name="type" defaultValue={item?.type ?? "internship"} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
              {EXPERIENCE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="exp-title">Title</Label>
            <Input id="exp-title" name="title" defaultValue={item?.title} />
            {err("title") && <p className="text-sm text-destructive">{err("title")}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="exp-org">Organization</Label>
              <Input id="exp-org" name="organization" defaultValue={item?.organization} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp-loc">Location</Label>
              <Input id="exp-loc" name="location" defaultValue={item?.location ?? ""} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp-start">Start (YYYY-MM)</Label>
              <Input id="exp-start" name="startDate" placeholder="2024-07" defaultValue={month(item?.startDate ?? null)} />
              {err("startDate") && <p className="text-sm text-destructive">{err("startDate")}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="exp-end">End (YYYY-MM, empty = present)</Label>
              <Input id="exp-end" name="endDate" placeholder="2024-08" defaultValue={month(item?.endDate ?? null)} />
              {err("endDate") && <p className="text-sm text-destructive">{err("endDate")}</p>}
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="exp-desc">Description</Label>
            <Textarea id="exp-desc" name="description" rows={3} defaultValue={item?.description} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="exp-cred">Credential link</Label>
            <Input id="exp-cred" name="credentialUrl" type="url" placeholder="https://…" defaultValue={item?.credentialUrl ?? ""} />
            {err("credentialUrl") && <p className="text-sm text-destructive">{err("credentialUrl")}</p>}
          </div>
          <Button type="submit" disabled={pending}>
            Save
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ExperienceAdmin({ groups }: { groups: Record<ExperienceType, ExperienceItem[]> }) {
  const router = useRouter();
  const [editing, setEditing] = useState<ExperienceItem | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<ExperienceItem | null>(null);
  const [pending, start] = useTransition();

  const edit = (item: ExperienceItem | null) => {
    setEditing(item);
    setOpen(true);
  };

  async function saveOrder(ids: string[]) {
    const r = await reorderExperienceAction(ids);
    if (r.ok) toast.success("Order saved");
    else toast.error("The order couldn't be saved.");
  }

  return (
    <div className="space-y-8">
      <Button onClick={() => edit(null)}>Add item</Button>
      {EXPERIENCE_TYPES.map(({ value, label }) => (
        <section key={value} aria-labelledby={`h-${value}`} className="space-y-2">
          <h2 id={`h-${value}`} className="text-lg font-semibold text-white-50">
            {label}
          </h2>
          {groups[value].length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing here yet.</p>
          ) : (
            <SortableList
              items={groups[value]}
              label={label}
              itemLabel={(i) => i.title}
              onReorder={saveOrder}
              renderItem={(i) => (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium text-white-50">{i.title}</span>
                  {i.organization && <span>{i.organization}</span>}
                  <span className="text-muted-foreground">
                    {[pretty(i.startDate), i.startDate ? (pretty(i.endDate) ?? "Present") : null].filter(Boolean).join(" – ")}
                  </span>
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => edit(i)}>
                      Edit
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleting(i)}>
                      Delete
                    </Button>
                  </span>
                </div>
              )}
            />
          )}
        </section>
      ))}
      <ExperienceDialog key={editing?.id ?? "new"} item={editing} open={open} onOpenChange={setOpen} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.title ?? ""}”?`}
        description="This can't be undone."
        confirmLabel="Delete item"
        pending={pending}
        onConfirm={() =>
          start(async () => {
            if (!deleting) return;
            const r = await deleteExperienceAction(deleting.id);
            setDeleting(null);
            if (!r.ok) return void toast.error("Couldn't delete it.");
            toast.success("Deleted");
            router.refresh();
          })
        }
      />
    </div>
  );
}

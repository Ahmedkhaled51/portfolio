"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import {
  deleteSkillAction,
  renameGroupAction,
  reorderSkillsAction,
  saveSkillAction,
} from "@/app/admin/(dashboard)/skills/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FieldIssue } from "@/lib/action-result";
import type { SkillGroup, SkillWithEvidence } from "@/server/skills";
import { ConfirmDialog } from "./confirm-dialog";
import { SortableList } from "./sortable-list";

type ProjectOption = { id: string; title: string };
type Editing = { skill: SkillWithEvidence | null; group: string };

function SkillDialog({
  editing,
  groups,
  projects,
  onClose,
}: {
  editing: Editing | null;
  groups: string[];
  projects: ProjectOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [pending, start] = useTransition();
  const err = (p: string) => issues.find((i) => i.path === p || i.path.startsWith(`${p}.`))?.message;
  const linked = new Set(editing?.skill?.projects.map((p) => p.id));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const values = { group: String(f.get("group") ?? ""), name: String(f.get("name") ?? ""), projectIds: f.getAll("projectIds").map(String) };
    start(async () => {
      const r = await saveSkillAction(editing?.skill?.id ?? null, values);
      if (!r.ok) {
        if (r.error === "UNAUTHORIZED") toast.error("Your session expired, please log in again.");
        else if (r.message) toast.error(r.message);
        setIssues(r.issues ?? []);
        return;
      }
      toast.success("Saved");
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing?.skill ? "Edit skill" : "Add skill"}</DialogTitle>
          <DialogDescription>Link the projects that prove this skill. No levels or percentages.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3" noValidate>
          <div className="space-y-1">
            <Label htmlFor="skill-group">Group</Label>
            <Input id="skill-group" name="group" list="skill-groups" defaultValue={editing?.group} />
            <datalist id="skill-groups">
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
            {err("group") && <p className="text-sm text-destructive">{err("group")}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="skill-name">Skill</Label>
            <Input id="skill-name" name="name" defaultValue={editing?.skill?.name} />
            {err("name") && <p className="text-sm text-destructive">{err("name")}</p>}
          </div>
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">Proven by</legend>
            {projects.length === 0 && <p className="text-sm text-muted-foreground">No projects yet.</p>}
            <div className="max-h-48 space-y-1 overflow-y-auto">
              {projects.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="projectIds" value={p.id} defaultChecked={linked.has(p.id)} />
                  {p.title}
                </label>
              ))}
            </div>
            {err("projectIds") && <p className="text-sm text-destructive">{err("projectIds")}</p>}
          </fieldset>
          <Button type="submit" disabled={pending}>
            Save
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function GroupHeading({ group, headingId }: { group: string; headingId: string }) {
  const router = useRouter();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(group);
  async function save(e: FormEvent) {
    e.preventDefault();
    const r = await renameGroupAction(group, name);
    if (!r.ok) return void toast.error(r.message ?? "Couldn't rename the group.");
    setRenaming(false);
    router.refresh();
  }
  if (renaming) {
    return (
      <form onSubmit={save} className="flex items-center gap-2">
        <Input aria-label={`New name for ${group}`} value={name} onChange={(e) => setName(e.target.value)} className="max-w-xs" />
        <Button size="sm" type="submit">
          Rename
        </Button>
        <Button size="sm" variant="ghost" type="button" onClick={() => setRenaming(false)}>
          Cancel
        </Button>
      </form>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <h2 id={headingId} className="text-lg font-semibold text-white-50">
        {group}
      </h2>
      <Button size="sm" variant="ghost" onClick={() => setRenaming(true)} aria-label={`Rename group ${group}`}>
        Rename
      </Button>
    </div>
  );
}

export function SkillsEditor({ groups, projects }: { groups: SkillGroup[]; projects: ProjectOption[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<SkillWithEvidence | null>(null);
  const [pending, start] = useTransition();

  async function saveOrder(ids: string[]) {
    const r = await reorderSkillsAction(ids);
    if (r.ok) toast.success("Order saved");
    else toast.error("The order couldn't be saved.");
  }

  return (
    <div className="space-y-8">
      <Button onClick={() => setEditing({ skill: null, group: "" })}>Add skill</Button>
      {groups.length === 0 && <p className="text-sm text-muted-foreground">No skills yet.</p>}
      {groups.map(({ group, skills }, index) => (
        <section key={group} aria-labelledby={`skill-group-${index}`} className="space-y-2">
          <GroupHeading group={group} headingId={`skill-group-${index}`} />
          <SortableList
            items={skills}
            label={`${group} skills`}
            itemLabel={(s) => s.name}
            onReorder={saveOrder}
            renderItem={(s) => (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-white-50">{s.name}</span>
                {s.projects.length === 0 ? (
                  <span className="text-xs text-muted-foreground">No evidence linked yet</span>
                ) : (
                  s.projects.map((p) => (
                    <Badge key={p.id} variant="outline">
                      {p.title}
                    </Badge>
                  ))
                )}
                <span className="ml-auto flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing({ skill: s, group })}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleting(s)}>
                    Delete
                  </Button>
                </span>
              </div>
            )}
          />
        </section>
      ))}
      <SkillDialog
        key={editing?.skill?.id ?? `new-${editing?.group}`}
        editing={editing}
        groups={groups.map((g) => g.group)}
        projects={projects}
        onClose={() => setEditing(null)}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting?.name ?? ""}”?`}
        description="The skill and its evidence links are removed. Projects stay."
        confirmLabel="Delete skill"
        pending={pending}
        onConfirm={() =>
          start(async () => {
            if (!deleting) return;
            const r = await deleteSkillAction(deleting.id);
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

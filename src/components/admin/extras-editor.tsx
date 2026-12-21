"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { deleteExtraAction, reorderExtrasAction, saveExtraAction } from "@/app/admin/(dashboard)/extras/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { FieldIssue } from "@/lib/action-result";
import type { ExtraKind } from "@/lib/validation/extras";
import type { ExtraRow, PhotoItem } from "@/server/extras";
import type { MediaItem } from "@/server/media";
import { ConfirmDialog } from "./confirm-dialog";
import { MediaPicker } from "./media-picker";
import { SortableList } from "./sortable-list";

type Data = Record<ExtraKind, ExtraRow[]>;
const text = (row: ExtraRow, key: string) => String(row.payload[key] ?? "");

/** Turns a form into a payload: empty strings are dropped, "on" checkboxes become booleans. */
function formPayload(form: HTMLFormElement, booleans: string[] = []): Record<string, unknown> {
  const f = new FormData(form);
  const out: Record<string, unknown> = {};
  for (const [k, v] of f.entries()) if (typeof v === "string" && v !== "" && !booleans.includes(k)) out[k] = v;
  for (const b of booleans) out[b] = f.get(b) === "on";
  return out;
}

function useSave(kind: ExtraKind) {
  const router = useRouter();
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [pending, start] = useTransition();
  function save(payload: Record<string, unknown>, id: string | undefined, after?: () => void) {
    start(async () => {
      const r = await saveExtraAction(kind, payload, id);
      if (!r.ok) {
        if (r.error === "UNAUTHORIZED") toast.error("Your session expired, please log in again.");
        else toast.error(r.message ?? "Please fix the highlighted fields.");
        setIssues(r.issues ?? []);
        return;
      }
      setIssues([]);
      toast.success("Saved");
      after?.();
      router.refresh();
    });
  }
  const err = (p: string) => issues.find((i) => i.path === p)?.message;
  return { save, pending, err };
}

function Field({ label, error, children, id }: { label: string; error?: string; children: ReactNode; id: string }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function ItemList({ kind, label, rows, render }: { kind: ExtraKind; label: string; rows: ExtraRow[]; render: (r: ExtraRow) => ReactNode }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<ExtraRow | null>(null);
  const [pending, start] = useTransition();
  async function saveOrder(ids: string[]) {
    const r = await reorderExtrasAction(kind, ids);
    if (r.ok) toast.success("Order saved");
    else toast.error("The order couldn't be saved.");
  }
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Nothing here yet.</p>;
  const name = (r: ExtraRow) => text(r, "title") || text(r, "topic") || text(r, "caption") || text(r, "place") || "Photo";
  return (
    <>
      <SortableList
        items={rows}
        label={label}
        itemLabel={name}
        onReorder={saveOrder}
        renderItem={(r) => (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {render(r)}
            <Button size="sm" variant="ghost" className="ml-auto text-destructive" onClick={() => setDeleting(r)}>
              Delete
            </Button>
          </div>
        )}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete “${deleting ? name(deleting) : ""}”?`}
        description="This can't be undone."
        confirmLabel="Delete"
        pending={pending}
        onConfirm={() =>
          start(async () => {
            if (!deleting) return;
            const r = await deleteExtraAction(deleting.id);
            setDeleting(null);
            if (!r.ok) return void toast.error("Couldn't delete it.");
            toast.success("Deleted");
            router.refresh();
          })
        }
      />
    </>
  );
}

function SecretJournalTab({ rows }: { rows: ExtraRow[] }) {
  const id = useId();
  const { save, pending, err } = useSave("secret_journal");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    save(formPayload(form), undefined, () => form.reset());
  }
  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="max-w-xl space-y-3" noValidate>
        <div className="grid gap-3 sm:grid-cols-[1fr_6rem]">
          <Field id={`${id}-t`} label="Title" error={err("title")}>
            <Input id={`${id}-t`} name="title" />
          </Field>
          <Field id={`${id}-s`} label="Sticker" error={err("sticker")}>
            <Input id={`${id}-s`} name="sticker" placeholder="🌿" />
          </Field>
        </div>
        <Field id={`${id}-b`} label="Text" error={err("body")}>
          <Textarea id={`${id}-b`} name="body" rows={3} />
        </Field>
        <Button type="submit" disabled={pending}>
          Add
        </Button>
      </form>
      <ItemList
        kind="secret_journal"
        label="Secret Journal"
        rows={rows}
        render={(r) => (
          <>
            {text(r, "sticker") && <span aria-hidden>{text(r, "sticker")}</span>}
            <span className="font-medium text-white-50">{text(r, "title")}</span>
            <span className="line-clamp-1 text-muted-foreground">{text(r, "body")}</span>
          </>
        )}
      />
    </div>
  );
}

function WatchlistTab({ rows }: { rows: ExtraRow[] }) {
  const id = useId();
  const { save, pending, err } = useSave("watchlist");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    save(formPayload(form, ["watched"]), undefined, () => form.reset());
  }
  function toggleWatched(r: ExtraRow) {
    save({ ...r.payload, watched: !r.payload.watched }, r.id);
  }
  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="max-w-xl space-y-3" noValidate>
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <Field id={`${id}-t`} label="Title" error={err("title")}>
            <Input id={`${id}-t`} name="title" />
          </Field>
          <Field id={`${id}-f`} label="Format" error={err("format")}>
            <select id={`${id}-f`} name="format" defaultValue="series" className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
              <option value="series">Series</option>
              <option value="film">Film</option>
            </select>
          </Field>
        </div>
        <Field id={`${id}-n`} label="Note" error={err("note")}>
          <Input id={`${id}-n`} name="note" />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="watched" /> Already watched
        </label>
        <Button type="submit" disabled={pending}>
          Add
        </Button>
      </form>
      <ItemList
        kind="watchlist"
        label="Watchlist"
        rows={rows}
        render={(r) => (
          <>
            <span className="font-medium text-white-50">{text(r, "title")}</span>
            <Badge variant="outline">{text(r, "format") === "film" ? "Film" : "Series"}</Badge>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => toggleWatched(r)}>
              {r.payload.watched ? "Watched ✓" : "Mark watched"}
            </Button>
          </>
        )}
      />
    </div>
  );
}

function LearningTab({ rows }: { rows: ExtraRow[] }) {
  const id = useId();
  const { save, pending, err } = useSave("learning");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    save(formPayload(form), undefined, () => form.reset());
  }
  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="max-w-xl space-y-3" noValidate>
        <Field id={`${id}-t`} label="Topic" error={err("topic")}>
          <Input id={`${id}-t`} name="topic" />
        </Field>
        <Field id={`${id}-n`} label="Note" error={err("note")}>
          <Input id={`${id}-n`} name="note" />
        </Field>
        <Field id={`${id}-u`} label="Link" error={err("url")}>
          <Input id={`${id}-u`} name="url" type="url" placeholder="https://…" />
        </Field>
        <Button type="submit" disabled={pending}>
          Add
        </Button>
      </form>
      <ItemList
        kind="learning"
        label="Learning now"
        rows={rows}
        render={(r) => (
          <>
            <span className="font-medium text-white-50">{text(r, "topic")}</span>
            <span className="text-muted-foreground">{text(r, "note")}</span>
          </>
        )}
      />
    </div>
  );
}

function SnippetTab({ rows }: { rows: ExtraRow[] }) {
  const id = useId();
  const current = rows[0];
  const { save, pending, err } = useSave("snippet");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    save(formPayload(e.currentTarget), current?.id);
  }
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-3" noValidate>
      <p className="text-sm text-muted-foreground">There is one snippet: the star code. Saving replaces it.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <Field id={`${id}-t`} label="Title" error={err("title")}>
          <Input id={`${id}-t`} name="title" defaultValue={current ? text(current, "title") : ""} />
        </Field>
        <Field id={`${id}-l`} label="Language" error={err("language")}>
          <select
            id={`${id}-l`}
            name="language"
            defaultValue={current ? text(current, "language") : "cpp"}
            className="h-9 w-full rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="cpp">C++</option>
            <option value="python">Python</option>
            <option value="text">Plain text</option>
          </select>
        </Field>
      </div>
      <Field id={`${id}-c`} label="Code" error={err("code")}>
        <Textarea id={`${id}-c`} name="code" rows={10} className="font-mono" spellCheck={false} defaultValue={current ? text(current, "code") : ""} />
      </Field>
      <Button type="submit" disabled={pending}>
        Save snippet
      </Button>
    </form>
  );
}

function PhotosTab({ rows, photos }: { rows: ExtraRow[]; photos: PhotoItem[] }) {
  const id = useId();
  const [picked, setPicked] = useState<MediaItem | null>(null);
  const { save, pending, err } = useSave("photo");
  const urls = new Map(photos.map((p) => [p.id, p.url]));
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    save({ ...formPayload(form), mediaId: picked?.id }, undefined, () => {
      form.reset();
      setPicked(null);
    });
  }
  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="max-w-xl space-y-3" noValidate>
        <p className="text-sm text-muted-foreground">Photos you took. They appear on the “Through my lens” page and in About.</p>
        <MediaPicker kind="image" label="Photo" value={picked} onChange={setPicked} />
        {err("mediaId") && <p className="text-sm text-destructive">{err("mediaId")}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id={`${id}-c`} label="Caption" error={err("caption")}>
            <Input id={`${id}-c`} name="caption" />
          </Field>
          <Field id={`${id}-p`} label="Place" error={err("place")}>
            <Input id={`${id}-p`} name="place" placeholder="Cairo" />
          </Field>
        </div>
        <Button type="submit" disabled={pending}>
          Add photo
        </Button>
      </form>
      <ItemList
        kind="photo"
        label="Photos"
        rows={rows}
        render={(r) => (
          <>
            {urls.get(r.id) && (
              // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
              <img src={urls.get(r.id)} alt="" className="size-12 rounded object-cover" />
            )}
            <span className="text-white-50">{text(r, "caption") || "No caption"}</span>
            {text(r, "place") && <span className="text-muted-foreground">{text(r, "place")}</span>}
          </>
        )}
      />
    </div>
  );
}

export function ExtrasEditor({ data, photos }: { data: Data; photos: PhotoItem[] }) {
  return (
    <Tabs defaultValue="secret_journal">
      <TabsList>
        <TabsTrigger value="secret_journal">Secret Journal</TabsTrigger>
        <TabsTrigger value="watchlist">Watchlist</TabsTrigger>
        <TabsTrigger value="learning">Learning now</TabsTrigger>
        <TabsTrigger value="snippet">Snippet</TabsTrigger>
        <TabsTrigger value="photo">Photos</TabsTrigger>
      </TabsList>
      <TabsContent value="secret_journal" className="pt-4">
        <SecretJournalTab rows={data.secret_journal} />
      </TabsContent>
      <TabsContent value="watchlist" className="pt-4">
        <WatchlistTab rows={data.watchlist} />
      </TabsContent>
      <TabsContent value="learning" className="pt-4">
        <LearningTab rows={data.learning} />
      </TabsContent>
      <TabsContent value="snippet" className="pt-4">
        <SnippetTab rows={data.snippet} />
      </TabsContent>
      <TabsContent value="photo" className="pt-4">
        <PhotosTab rows={data.photo} photos={photos} />
      </TabsContent>
    </Tabs>
  );
}

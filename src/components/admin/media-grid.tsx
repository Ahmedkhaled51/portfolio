"use client";

import { FileText } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteMediaAction, replaceMediaAction, updateMediaMetaAction } from "@/app/admin/(dashboard)/media/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mediaUrl } from "@/lib/media-url";
import { precheckFile, uploadFile } from "@/lib/upload-client";
import type { MediaItem } from "@/server/media";
import { ConfirmDialog } from "./confirm-dialog";

export function MediaThumb({ item, size = 160 }: { item: MediaItem; size?: number }) {
  if (item.format === "pdf") {
    return (
      <div className="flex aspect-square items-center justify-center rounded bg-night-800" style={{ width: size }}>
        <FileText aria-hidden className="size-8 text-muted-foreground" />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary-size library item
  return <img src={mediaUrl(item.url, { width: size * 2 })} alt={item.alt} width={size} height={size} className="aspect-square rounded object-cover" style={{ width: size }} />;
}

const usageLabel = (n: number) => (n === 0 ? "Unused" : `Used in ${n} place${n === 1 ? "" : "s"}`);

function MediaCard({ item, onChange, onRemove }: { item: MediaItem; onChange: (m: MediaItem) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [alt, setAlt] = useState(item.alt);
  const [tags, setTags] = useState(item.tags.join(", "));
  const [folder, setFolder] = useState(item.folder ?? "");
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();

  const fail = (r: { error: string; message?: string }): void => {
    toast.error(r.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : (r.message ?? "Something went wrong."));
  };

  function save() {
    start(async () => {
      const r = await updateMediaMetaAction(item.id, { alt, tags: tags.split(",").map((t) => t.trim()).filter(Boolean), folder: folder || null });
      if (!r.ok) return fail(r);
      onChange(r.data);
      setEditing(false);
      toast.success("Saved");
    });
  }

  function replace(file: File | undefined) {
    if (!file) return;
    const kind = item.format === "pdf" ? "cv" : "image";
    const problem = precheckFile(file, kind);
    if (problem) {
      toast.error(problem);
      return;
    }
    start(async () => {
      const up = await uploadFile(file, kind);
      if (!up.ok) return void toast.error(up.message);
      const r = await replaceMediaAction(item.id, up.publicId);
      if (!r.ok) return fail(r);
      onChange(r.data);
      toast.success("Replaced");
    });
  }

  function remove() {
    start(async () => {
      const r = await deleteMediaAction(item.id);
      setConfirm(false);
      if (!r.ok) return fail(r);
      onRemove();
      toast.success("Deleted");
    });
  }

  return (
    <li className="space-y-2 rounded-lg border p-3">
      <MediaThumb item={item} />
      {editing ? (
        <div className="space-y-2">
          <Input aria-label="Alt text" value={alt} onChange={(e) => setAlt(e.target.value)} />
          <Input aria-label="Tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tags, comma, separated" />
          <Input aria-label="Folder" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="folder" />
          <div className="flex gap-2">
            <Button size="sm" onClick={save} disabled={pending}>
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="line-clamp-2 text-sm">{item.alt}</p>
          <div className="flex flex-wrap gap-1">
            <Badge variant={item.usage ? "default" : "secondary"}>{usageLabel(item.usage)}</Badge>
            {item.folder && <Badge variant="outline">{item.folder}</Badge>}
            {item.tags.map((t) => (
              <Badge key={t} variant="outline">
                #{t}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <label className="inline-flex cursor-pointer items-center rounded-md px-3 text-sm hover:bg-accent">
              Replace
              <input
                type="file"
                className="sr-only"
                accept={item.format === "pdf" ? "application/pdf" : "image/jpeg,image/png,image/webp,image/avif"}
                onChange={(e) => replace(e.target.files?.[0])}
              />
            </label>
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setConfirm(true)} disabled={pending}>
              Delete
            </Button>
          </div>
        </>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Delete this file?"
        description={item.usage ? `${usageLabel(item.usage)}. Remove it there first.` : "It will be removed from storage. This can't be undone."}
        confirmLabel="Delete file"
        pending={pending}
        onConfirm={remove}
      />
    </li>
  );
}

export function MediaGrid({ initial }: { initial: MediaItem[] }) {
  const [items, setItems] = useState(initial);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setItems(initial);
  }
  const allTags = useMemo(() => [...new Set(items.flatMap((i) => i.tags))].sort(), [items]);
  const shown = items.filter(
    (i) =>
      (!query || `${i.alt} ${i.folder ?? ""}`.toLowerCase().includes(query.toLowerCase())) && (!tag || i.tags.includes(tag)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Input aria-label="Search media" placeholder="Search by alt text or folder" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-xs" />
        <select aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)} className="h-9 rounded-md border bg-transparent px-2 text-sm">
          <option value="">All tags</option>
          {allTags.map((t) => (
            <option key={t} value={t}>
              #{t}
            </option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files yet.</p>
      ) : (
        <ul aria-label="Media library" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {shown.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              onChange={(m) => setItems((all) => all.map((x) => (x.id === m.id ? m : x)))}
              onRemove={() => setItems((all) => all.filter((x) => x.id !== item.id))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

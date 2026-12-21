"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { savePostAction } from "@/app/admin/(dashboard)/journal/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAutosave } from "@/hooks/use-autosave";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { toFieldIssues, type FieldIssue } from "@/lib/action-result";
import { EMPTY_DOC, type RichTextDoc } from "@/lib/rich-text/sanitize";
import { POST_CATEGORIES, postInputSchema, type PostCategory, type PostInput } from "@/lib/validation/post";
import type { MediaItem } from "@/server/media";
import type { PostStatus } from "@/server/posts";
import { MediaPicker } from "./media-picker";
import { RichTextEditor } from "./rich-text-editor";

type Values = { title: string; excerpt: string; category: PostCategory | ""; tags: string; body: RichTextDoc };

type Props = { id: string | null; initial?: PostInput; initialCover?: MediaItem | null; status?: PostStatus };

export function SessionExpiredBanner() {
  return (
    <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
      Your session expired, please log in again. Your changes are still here:{" "}
      <Link href="/admin/login" target="_blank" className="underline">
        sign in in a new tab
      </Link>
      , then press Save again.
    </p>
  );
}

export function PostForm({ id, initial, initialCover = null, status = "draft" }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    title: initial?.title ?? "",
    excerpt: initial?.excerpt ?? "",
    category: initial?.category ?? "",
    tags: (initial?.tags ?? []).join(", "),
    body: initial?.body ?? EMPTY_DOC,
  });
  const [cover, setCover] = useState<MediaItem | null>(initialCover);
  const [dirty, setDirty] = useState(false);
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [saving, setSaving] = useState(false);

  useUnsavedGuard(dirty);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setDirty(true);
  };
  const err = (path: string) => issues.find((i) => i.path === path || i.path.startsWith(`${path}.`))?.message;

  const payload = () => ({
    title: values.title,
    excerpt: values.excerpt,
    category: values.category || undefined,
    tags: values.tags.split(",").map((t) => t.trim()).filter(Boolean),
    body: values.body,
    coverId: cover?.id ?? null,
  });

  const autosave = useAutosave({
    enabled: !!id && status === "draft" && dirty && !sessionExpired,
    save: async () => {
      const result = await savePostAction(id, payload());
      if (result.ok) setDirty(false);
      else if (result.error === "UNAUTHORIZED") setSessionExpired(true);
      return result;
    },
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const data = payload();
    const local = postInputSchema.safeParse(data);
    if (!local.success) {
      setIssues(toFieldIssues(local.error.issues));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    const result = await savePostAction(id, data);
    setSaving(false);
    if (!result.ok) {
      if (result.error === "UNAUTHORIZED") setSessionExpired(true);
      else {
        setIssues(result.issues ?? []);
        toast.error(result.message ?? "Please fix the highlighted fields.");
      }
      return;
    }
    setIssues([]);
    setDirty(false);
    setSessionExpired(false);
    toast.success("Saved");
    if (!id) router.replace(`/admin/journal/${result.data.id}`);
    else router.refresh();
  }

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6" noValidate>
      {sessionExpired && <SessionExpiredBanner />}
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} />
        {err("title") && <p className="text-sm text-destructive">{err("title")}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            value={values.category}
            onChange={(e) => set("category", e.target.value as PostCategory)}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">Choose…</option>
            {POST_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          {err("category") && <p className="text-sm text-destructive">{err("category")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="tags">Tags</Label>
          <Input id="tags" value={values.tags} onChange={(e) => set("tags", e.target.value)} placeholder="rag, fastapi" />
          <p className="text-xs text-muted-foreground">Comma-separated.</p>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="excerpt">Excerpt</Label>
        <Textarea id="excerpt" rows={2} value={values.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
        <p className="text-xs text-muted-foreground">Shown on the journal list. Max 300 characters.</p>
      </div>
      <MediaPicker
        kind="image"
        label="Cover image"
        value={cover}
        onChange={(item) => {
          setCover(item);
          setDirty(true);
        }}
      />
      <div className="space-y-2">
        <p className="text-sm font-medium">Body</p>
        <RichTextEditor label="Body" value={values.body} onChange={(doc) => set("body", doc)} />
        {err("body") && <p className="text-sm text-destructive">{err("body")}</p>}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving}>
          Save
        </Button>
        {autosave.status === "saved" && autosave.lastSavedAt && (
          <p role="status" className="text-xs text-muted-foreground">
            Draft autosaved at {autosave.lastSavedAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>
    </form>
  );
}

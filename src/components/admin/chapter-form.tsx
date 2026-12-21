"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { saveChapterAction } from "@/app/admin/(dashboard)/journey/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAutosave } from "@/hooks/use-autosave";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { toFieldIssues, type FieldIssue } from "@/lib/action-result";
import { EMPTY_DOC, type RichTextDoc } from "@/lib/rich-text/sanitize";
import { chapterInputSchema, type ChapterInput } from "@/lib/validation/chapter";
import type { MediaItem } from "@/server/media";
import { LanternPicker } from "./lantern-picker";
import { MediaPicker } from "./media-picker";
import { SessionExpiredBanner } from "./post-form";
import { RichTextEditor } from "./rich-text-editor";

type Values = { title: string; yearLabel: string; summary: string; body: RichTextDoc; x: string; y: string };

type Props = {
  id: string | null;
  initial?: ChapterInput;
  initialIllustration?: MediaItem | null;
  mapImageUrl: string | null;
  publishState?: "draft" | "published";
};

const toNumber = (s: string) => (s.trim() === "" ? null : Number(s));

export function ChapterForm({ id, initial, initialIllustration = null, mapImageUrl, publishState = "draft" }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Values>({
    title: initial?.title ?? "",
    yearLabel: initial?.yearLabel ?? "",
    summary: initial?.summary ?? "",
    body: initial?.body ?? EMPTY_DOC,
    x: initial?.lanternX != null ? String(initial.lanternX) : "",
    y: initial?.lanternY != null ? String(initial.lanternY) : "",
  });
  const [illustration, setIllustration] = useState<MediaItem | null>(initialIllustration);
  const [dirty, setDirty] = useState(false);
  const [issues, setIssues] = useState<FieldIssue[]>([]);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [saving, setSaving] = useState(false);
  useUnsavedGuard(dirty);

  const set = (patch: Partial<Values>) => {
    setValues((v) => ({ ...v, ...patch }));
    setDirty(true);
  };
  const err = (path: string) => issues.find((i) => i.path === path)?.message;
  const payload = () => ({
    title: values.title,
    yearLabel: values.yearLabel,
    summary: values.summary,
    body: values.body,
    illustrationId: illustration?.id ?? null,
    lanternX: toNumber(values.x),
    lanternY: toNumber(values.y),
  });

  const autosave = useAutosave({
    enabled: !!id && publishState === "draft" && dirty && !sessionExpired,
    save: async () => {
      const result = await saveChapterAction(id, payload());
      if (result.ok) setDirty(false);
      else if (result.error === "UNAUTHORIZED") setSessionExpired(true);
      return result;
    },
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const data = payload();
    const local = chapterInputSchema.safeParse(data);
    if (!local.success) {
      setIssues(toFieldIssues(local.error.issues));
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setSaving(true);
    const result = await saveChapterAction(id, data);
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
    toast.success("Saved");
    if (!id) router.replace(`/admin/journey/${result.data.id}`);
    else router.refresh();
  }

  const lanternError = err("lanternX") ?? err("lanternY");

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6" noValidate>
      {sessionExpired && <SessionExpiredBanner />}
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={values.title} onChange={(e) => set({ title: e.target.value })} />
          {err("title") && <p className="text-sm text-destructive">{err("title")}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="yearLabel">Year label</Label>
          <Input id="yearLabel" value={values.yearLabel} onChange={(e) => set({ yearLabel: e.target.value })} placeholder="2021" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="summary">Summary</Label>
        <Textarea id="summary" rows={3} value={values.summary} onChange={(e) => set({ summary: e.target.value })} />
        <p className="text-xs text-muted-foreground">The 2–4 short paragraphs on the book spread. Max 400 characters.</p>
      </div>
      <MediaPicker
        kind="image"
        label="Illustration"
        value={illustration}
        onChange={(item) => {
          setIllustration(item);
          setDirty(true);
        }}
      />
      <LanternPicker imageUrl={mapImageUrl} x={values.x} y={values.y} onChange={(x, y) => set({ x, y })} error={lanternError} />
      <div className="space-y-2">
        <p className="text-sm font-medium">Full chapter (the “Read more” page)</p>
        <RichTextEditor label="Body" value={values.body} onChange={(body) => set({ body })} />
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

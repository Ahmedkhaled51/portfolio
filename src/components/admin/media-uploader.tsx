"use client";

import { Upload } from "lucide-react";
import { useId, useState, type DragEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { saveUploadedMediaAction } from "@/app/admin/(dashboard)/media/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { precheckFile, uploadFile, type UploadKind } from "@/lib/upload-client";
import type { MediaItem } from "@/server/media";

type Props = { kind: UploadKind; onUploaded: (item: MediaItem) => void };

export function MediaUploader({ kind, onUploaded }: Props) {
  const ids = useId();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const [tags, setTags] = useState("");
  const [folder, setFolder] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  function choose(next: File | null) {
    setFile(next);
    setProblem(next ? precheckFile(next, kind) : null);
    if (next && !alt) setAlt(kind === "cv" ? "Ahmed Khaled CV" : "");
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files[0] ?? null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    // React events bubble through the dialog's portal: without this, the form around the picker saves too.
    event.stopPropagation();
    if (!file || problem) return;
    if (!alt.trim()) {
      setProblem(kind === "cv" ? "Give the file a name" : "Describe the image (alt text is required)");
      return;
    }
    setProgress(0);
    const uploaded = await uploadFile(file, kind, setProgress);
    if (!uploaded.ok) {
      setProgress(null);
      setProblem(uploaded.message);
      return;
    }
    const saved = await saveUploadedMediaAction({
      publicId: uploaded.publicId,
      kind,
      alt,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      folder: folder || null,
    });
    setProgress(null);
    if (!saved.ok) {
      setProblem(saved.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : (saved.message ?? "The file couldn't be saved."));
      return;
    }
    toast.success("Uploaded");
    setFile(null);
    setAlt("");
    setTags("");
    onUploaded(saved.data);
  }

  const accept = kind === "cv" ? "application/pdf" : "image/jpeg,image/png,image/webp,image/avif";

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-dashed p-4" noValidate>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center gap-2 rounded-md p-4 text-center text-sm ${dragging ? "bg-lantern-400/10" : ""}`}
      >
        <Upload aria-hidden className="size-5 text-muted-foreground" />
        <p>Drag a file here, or</p>
        <Label htmlFor={`${ids}-file`} className="sr-only">
          Choose a file
        </Label>
        <input
          id={`${ids}-file`}
          type="file"
          accept={accept}
          aria-label="Choose a file"
          onChange={(e) => choose(e.target.files?.[0] ?? null)}
          className="text-sm"
        />
        <p className="text-xs text-muted-foreground">
          {kind === "cv" ? "PDF, up to 5 MB." : "JPG, PNG, WebP or AVIF, up to 10 MB."}
        </p>
      </div>

      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1 sm:col-span-3">
          <Label htmlFor={`${ids}-alt`}>{kind === "cv" ? "File name shown to visitors" : "Alt text"}</Label>
          <Input
            id={`${ids}-alt`}
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            placeholder={kind === "cv" ? "Ahmed Khaled CV" : "What the image shows, for screen readers"}
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor={`${ids}-tags`}>Tags</Label>
          <Input id={`${ids}-tags`} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="journey, 2024" />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${ids}-folder`}>Folder</Label>
          <Input id={`${ids}-folder`} value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="projects" />
        </div>
      </div>

      {progress !== null && (
        <progress value={progress} max={1} aria-label="Upload progress" className="w-full" />
      )}
      <Button type="submit" disabled={!file || !!problem || progress !== null}>
        Upload
      </Button>
    </form>
  );
}

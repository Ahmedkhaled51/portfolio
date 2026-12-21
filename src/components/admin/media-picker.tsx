"use client";

import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { listMediaAction } from "@/app/admin/(dashboard)/media/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MediaItem } from "@/server/media";
import { MediaThumb } from "./media-grid";
import { MediaUploader } from "./media-uploader";

type Props = {
  kind: "image" | "cv";
  /** The chosen item (or null). */
  value: MediaItem | null;
  onChange: (item: MediaItem | null) => void;
  label: string;
  /** Only the button (for toolbars); the chosen item is not shown. */
  compact?: boolean;
};

/** Every media field in the admin uses this: pick from the library or upload a new file. */
export function MediaPicker({ kind, value, onChange, label, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openPicker() {
    setOpen(true);
    const result = await listMediaAction({ kind });
    if (result.ok) setItems(result.data);
    else setError(result.error === "UNAUTHORIZED" ? "Your session expired, please log in again." : "Couldn't load the library.");
  }

  function pick(item: MediaItem) {
    onChange(item);
    setOpen(false);
  }

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>Pick a file from the library, or upload a new one.</DialogDescription>
        </DialogHeader>
        <MediaUploader kind={kind} onUploaded={pick} />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {items === null && !error && <p className="text-sm">Loading…</p>}
        {items && (
          <ul aria-label="Pick from library" className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => pick(item)}
                  className="w-full space-y-1 rounded-md p-1 text-left focus-visible:ring-2 focus-visible:ring-ring hover:bg-accent"
                  aria-label={`Use ${item.alt}`}
                >
                  <MediaThumb item={item} size={120} />
                  <span className="line-clamp-1 text-xs">{item.alt}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );

  if (compact) {
    return (
      <>
        <Button type="button" variant="ghost" size="icon" onClick={openPicker} aria-label={label} title={label}>
          <ImageIcon aria-hidden />
        </Button>
        {dialog}
      </>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-3">
        {value ? <MediaThumb item={value} size={80} /> : <p className="text-sm text-muted-foreground">None chosen</p>}
        <Button type="button" variant="secondary" size="sm" onClick={openPicker} aria-label={`Choose ${label}`}>
          {value ? "Change" : "Choose"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} aria-label={`Remove ${label}`}>
            Remove
          </Button>
        )}
      </div>

      {dialog}
    </div>
  );
}

"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MediaItem } from "@/server/media";
import { MediaThumb } from "./media-grid";
import { MediaPicker } from "./media-picker";

export type GalleryEntry = { item: MediaItem; caption: string };

const MAX = 20;

/** Ordered, captioned project gallery (spec §11). */
export function GalleryEditor({ value, onChange }: { value: GalleryEntry[]; onChange: (next: GalleryEntry[]) => void }) {
  const move = (from: number, to: number) => {
    const next = [...value];
    const [entry] = next.splice(from, 1);
    next.splice(to, 0, entry);
    onChange(next);
  };

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Gallery</legend>
      {value.length > 0 && (
        <ul aria-label="Gallery images" className="space-y-2">
          {value.map((entry, i) => (
            <li key={entry.item.id} className="flex items-center gap-3 rounded-md border p-2">
              <MediaThumb item={entry.item} size={64} />
              <Input
                aria-label={`Caption for image ${i + 1}`}
                placeholder="Caption (optional)"
                value={entry.caption}
                onChange={(e) => onChange(value.map((g, j) => (j === i ? { ...g, caption: e.target.value } : g)))}
              />
              <Button type="button" variant="ghost" size="icon" aria-label={`Move image ${i + 1} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                <ArrowUp aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Move image ${i + 1} down`}
                disabled={i === value.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown aria-hidden />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {value.length < MAX && (
        <MediaPicker
          kind="image"
          label="Add gallery image"
          value={null}
          onChange={(item) => item && !value.some((g) => g.item.id === item.id) && onChange([...value, { item, caption: "" }])}
        />
      )}
    </fieldset>
  );
}

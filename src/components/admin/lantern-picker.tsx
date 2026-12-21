"use client";

import { useId, type KeyboardEvent, type MouseEvent } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { nudgeLantern, pointToLantern, type LanternPoint } from "@/lib/lantern";

type Props = {
  /** The journey map image (Settings → journey map), or null when not uploaded yet. */
  imageUrl: string | null;
  /** Text values of the two coordinates, so a half-typed number isn't lost. */
  x: string;
  y: string;
  onChange: (x: string, y: string) => void;
  error?: string;
};

/** Spec §11: lantern x/y picked by clicking on the map image (arrow keys nudge by 0.01). */
export function LanternPicker({ imageUrl, x, y, onChange, error }: Props) {
  const ids = useId();
  const point: LanternPoint | null = x !== "" && y !== "" && !Number.isNaN(+x) && !Number.isNaN(+y) ? { x: +x, y: +y } : null;
  const set = (p: LanternPoint) => onChange(String(p.x), String(p.y));

  function onClick(event: MouseEvent<HTMLDivElement>) {
    set(pointToLantern(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect()));
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!event.key.startsWith("Arrow")) return;
    event.preventDefault();
    set(nudgeLantern(point ?? { x: 0.5, y: 0.5 }, event.key));
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Lantern on the journey map</legend>
      {imageUrl ? (
        <div
          role="application"
          aria-label="Journey map: click to place the lantern, or use the arrow keys"
          tabIndex={0}
          onClick={onClick}
          onKeyDown={onKeyDown}
          className="relative cursor-crosshair overflow-hidden rounded-md border focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- admin tool; exact pixel box needed */}
          <img src={imageUrl} alt="" className="block w-full select-none" draggable={false} />
          {point && (
            <span
              aria-hidden
              className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-lantern-400 shadow-[0_0_16px_#ffc37a]"
              style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }}
            />
          )}
        </div>
      ) : (
        <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
          Add the journey map image in Settings to place lanterns by clicking. Until then, type the position (0 = left/top, 1 =
          right/bottom).
        </p>
      )}
      <div className="grid max-w-sm grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor={`${ids}-x`}>Lantern X (0–1)</Label>
          <Input id={`${ids}-x`} inputMode="decimal" value={x} onChange={(e) => onChange(e.target.value, y)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${ids}-y`}>Lantern Y (0–1)</Label>
          <Input id={`${ids}-y`} inputMode="decimal" value={y} onChange={(e) => onChange(x, e.target.value)} />
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </fieldset>
  );
}

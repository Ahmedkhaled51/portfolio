"use client";

import { useEffect, useState } from "react";
import { ROOM_WIDE } from "@/content/room";

const ROOM_IMAGE = ROOM_WIDE;
const MAP_LANTERNS = ROOM_WIDE.lanterns;

const MAP_BOX = ROOM_WIDE.spots.map;

/**
 * Spec §7 journey: the wall map, sticky beside the book pages. Until the dedicated map art (A3)
 * is uploaded in Settings → Journey, it is cut out of the room picture. Each painted lantern
 * lights up as the reader reaches its share of the chapters.
 */
export function JourneyMap({ count, mapUrl }: { count: number; mapUrl: string | null }) {
  const [reached, setReached] = useState(0);

  useEffect(() => {
    const items = [...document.querySelectorAll<HTMLElement>("[data-chapter-index]")];
    const seen = new Set<number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) seen.add(Number(e.target.getAttribute("data-chapter-index")));
        if (seen.size) setReached(Math.max(...seen) + 1);
      },
      { rootMargin: "0px 0px -45% 0px" },
    );
    items.forEach((i) => observer.observe(i));
    return () => observer.disconnect();
  }, []);

  const lit = count ? Math.round((reached / count) * MAP_LANTERNS.length) : 0;

  // Lantern positions inside the cut-out map, in % of the map box.
  const inMap = (l: { x: number; y: number }) => ({
    left: `${((l.x - MAP_BOX.left) / MAP_BOX.width) * 100}%`,
    top: `${((l.y - MAP_BOX.top) / MAP_BOX.height) * 100}%`,
  });

  const crop = {
    backgroundImage: `url(${ROOM_IMAGE.src})`,
    backgroundSize: `${(100 / MAP_BOX.width) * 100}% ${(100 / MAP_BOX.height) * 100}%`,
    backgroundPosition: `${(MAP_BOX.left / (100 - MAP_BOX.width)) * 100}% ${(MAP_BOX.top / (100 - MAP_BOX.height)) * 100}%`,
    aspectRatio: `${(MAP_BOX.width * ROOM_IMAGE.width) / (MAP_BOX.height * ROOM_IMAGE.height)}`,
  };

  return (
    <figure className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white-50/10">
        {mapUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-transformed URL
          <img src={mapUrl} alt="" className="block w-full" />
        ) : (
          <div aria-hidden className="journey-map-crop w-full bg-no-repeat brightness-[0.55] saturate-[0.7]" style={crop} />
        )}
        {!mapUrl &&
          MAP_LANTERNS.map((l, i) => (
            <span
              key={i}
              aria-hidden
              className={`map-lantern absolute size-[9%] -translate-x-1/2 -translate-y-1/2 rounded-full ${i < lit ? "is-lit" : ""}`}
              style={inMap(l)}
            />
          ))}
      </div>
      <figcaption className="text-center text-sm text-mist-100/70" aria-live="polite">
        {reached > 0 ? `Lantern ${Math.min(reached, count)} of ${count}` : `${count} lanterns to light`}
      </figcaption>
    </figure>
  );
}

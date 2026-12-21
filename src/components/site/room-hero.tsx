"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ROOM_TALL,
  ROOM_WIDE,
  type Box,
  type HotspotKey,
  type RoomLayout,
} from "@/content/room";
import { useCalmMode } from "./calm-mode";

type Props = {
  labels: Record<"map" | "laptop" | "journal" | "me" | "coffee", string>;
  hasJourney: boolean;
  snippet: { title: string; code: string } | null;
  learning: string[];
};

const boxStyle = (b: Box): CSSProperties => ({
  left: `${b.left}%`,
  top: `${b.top}%`,
  width: `${b.width}%`,
  height: `${b.height}%`,
});

function useCairoTime() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Cairo",
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/** Spec §7: the illustrated room. Every object is a real link or button; scrolling still reaches everything. */
export function RoomHero({ labels, hasJourney, snippet, learning }: Props) {
  const [calm, toggleCalm] = useCalmMode();
  const [bookOpen, setBookOpen] = useState(false);
  const cairo = useCairoTime();

  const spotClass = "room-spot group absolute rounded-2xl outline-none";

  function render(key: HotspotKey, box: Box) {
    const style = boxStyle(box);
    const h = { key };
    const name = key in labels ? labels[key as keyof typeof labels] : "";
    switch (key) {
      case "map":
        return (
          <a
            key={h.key}
            href={hasJourney ? "#journey" : "/journey"}
            className={spotClass}
            style={style}
            aria-label={name}
          ></a>
        );
      case "laptop":
      case "journal":
      case "me": {
        const href = { laptop: "/projects", journal: "/journal", me: "/about" }[
          key
        ];
        return (
          <Link
            key={h.key}
            href={href}
            className={spotClass}
            style={style}
            aria-label={name}
          ></Link>
        );
      }
      case "coffee":
        return (
          <a
            key={h.key}
            href="#contact"
            className={spotClass}
            style={style}
            aria-label={name}
          ></a>
        );
      case "camera":
        return (
          <Link
            key={h.key}
            href="/photos"
            className={spotClass}
            style={style}
            aria-label="A camera on the shelf: photos I took"
          ></Link>
        );
      case "notebook":
        return (
          <Link
            key={h.key}
            href="/secret"
            className={spotClass}
            style={style}
            aria-label="A small notebook: open the secret journal"
          ></Link>
        );
      case "book":
        return (
          <button
            key={h.key}
            type="button"
            onClick={() => setBookOpen(true)}
            className={spotClass}
            style={style}
            aria-label="A book on the shelf: the one-loop star program"
          ></button>
        );
      case "plants":
        return (
          <Link
            key={h.key}
            href="/about#skills"
            className={`${spotClass} plants-sway`}
            style={style}
            aria-label="Mint and basil, I grow these at home. What I'm growing"
          ></Link>
        );
      case "window":
        return (
          <span
            key={h.key}
            tabIndex={0}
            className={spotClass}
            style={style}
            role="note"
            aria-label={`Cairo time ${cairo ?? ""}, UTC+2, open to remote`}
          ></span>
        );
      case "lamp":
        return (
          <button
            key={h.key}
            type="button"
            onClick={toggleCalm}
            aria-pressed={calm}
            className={spotClass}
            style={style}
            aria-label="Desk lamp: toggle calm mode"
          ></button>
        );
    }
  }

  function layer(room: RoomLayout, variant: "wide" | "tall") {
    return (
      <div className={`room-layer room-${variant} absolute inset-0`}>
        <Image
          src={room.src}
          alt="An illustration of Ahmed at his desk at night: a laptop, an open journal, a camera on the shelf, a cup of coffee, a desk lamp, plants, and a Life Journey map with glowing lanterns on the wall."
          width={room.width}
          height={room.height}
          // Lazy + hidden layer = never downloaded: each screen loads only its own drawing.
          loading="lazy"
          fetchPriority="high"
          sizes={variant === "wide" ? "(min-aspect-ratio: 16/9) 100vw, 178vh" : "100vw"}
          className="room-image block h-full w-full"
        />
        {/* Ambient overlays (decorative; off under reduced motion and calm mode). */}
        <div
          aria-hidden
          className="ambient pointer-events-none absolute inset-0"
        >
          <span
            className="ambient-lamp absolute size-[28%] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: `${room.lampGlow.x}%`, top: `${room.lampGlow.y}%` }}
          />
          <span className="ambient-stars absolute" style={boxStyle(room.sky)} />
          {room.lanterns.map((l, i) => (
            <span
              key={i}
              className="ambient-lantern absolute size-[3.2%] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${l.x}%`,
                top: `${l.y}%`,
                animationDelay: `${(i * 0.7) % 3}s`,
              }}
            />
          ))}
          <svg
            className="ambient-steam absolute w-[5%] -translate-x-1/2"
            style={{ left: `${room.steam.x}%`, top: `${room.steam.y - 10}%` }}
            viewBox="0 0 40 80"
          >
            {[8, 20, 32].map((x, i) => (
              <path
                key={x}
                d={`M${x} 78 C ${x - 8} 60, ${x + 8} 45, ${x} 28 S ${x - 6} 8, ${x} 0`}
                style={{ animationDelay: `${i * 0.9}s` }}
              />
            ))}
          </svg>
        </div>
        {(Object.entries(room.spots) as [HotspotKey, Box][]).map(([key, box]) =>
          render(key, box),
        )}
      </div>
    );
  }

  return (
    <div className="room relative h-full w-full">
      {layer(ROOM_WIDE, "wide")}
      {layer(ROOM_TALL, "tall")}
      <Dialog open={bookOpen} onOpenChange={setBookOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{snippet?.title || "One loop"}</DialogTitle>
            <DialogDescription>
              The star pattern everyone prints with nested loops, written with a
              single for loop.
            </DialogDescription>
          </DialogHeader>
          {snippet ? (
            <pre className="max-h-72 overflow-auto rounded-lg bg-night-950 p-4 text-sm text-mist-100">
              <code>{snippet.code}</code>
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">
              The code is still being typed in. Come back soon.
            </p>
          )}
          {learning.length > 0 && (
            <div className="space-y-1">
              <p className="text-sm font-medium">Currently learning</p>
              <ul className="list-inside list-disc text-sm text-muted-foreground">
                {learning.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The home hero (Ahmed, 2026-12-20): the room fills the screen and the words sit on it, on the
 * left. Scrolling pushes the words toward the camera until they pass behind it; only then do the
 * room's objects become clickable.
 * Progress is written to the CSS variable --p (0 → 1); globals.css does the rest, and drops
 * the effect under reduced motion.
 */
export function HeroScroll({ words, room }: { words: ReactNode; room: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const total = el.offsetHeight - window.innerHeight;
      const p = total > 0 ? Math.min(1, Math.max(0, -el.getBoundingClientRect().top / total)) : 1;
      el.style.setProperty("--p", p.toFixed(4));
      el.toggleAttribute("data-words-gone", p > 0.45);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <section ref={ref} aria-labelledby="hero-title" className="hero-scroll relative">
      <div className="hero-stage">
        <div className="hero-room">{room}</div>
        <div aria-hidden className="hero-shade" />
        <div className="hero-words">{words}</div>
      </div>
    </section>
  );
}

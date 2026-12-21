export type LanternPoint = { x: number; y: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const round4 = (n: number) => Math.round(n * 10_000) / 10_000;

/** A click on the map image → lantern position as fractions of the image (0–1), 4 decimals. */
export function pointToLantern(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): LanternPoint {
  return {
    x: round4(clamp01((clientX - rect.left) / rect.width)),
    y: round4(clamp01((clientY - rect.top) / rect.height)),
  };
}

const STEP = 0.01;
const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

/** Keyboard nudge for the lantern marker (arrow keys, 0.01 per press). */
export function nudgeLantern(point: LanternPoint, key: string): LanternPoint {
  const [dx, dy] = MOVES[key] ?? [0, 0];
  return { x: round4(clamp01(point.x + dx)), y: round4(clamp01(point.y + dy)) };
}

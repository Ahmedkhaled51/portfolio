/**
 * The illustrated room (spec §7), in two drawings of the same room: a wide one for landscape
 * screens and a tall one for phones. Every position is a percentage of its picture, measured on
 * public/room/room-wide.webp (1672×941) and public/room/room-tall.webp (1086×1448).
 */
export type Box = { left: number; top: number; width: number; height: number };
export type Point = { x: number; y: number };

export type HotspotKey =
  | "map"
  | "laptop"
  | "journal"
  | "me"
  | "coffee"
  | "camera"
  | "notebook"
  | "book"
  | "plants"
  | "window"
  | "lamp";

export type RoomLayout = {
  src: string;
  width: number;
  height: number;
  /** Drawn in this order, so a later box wins where two overlap. */
  spots: Record<HotspotKey, Box>;
  lanterns: Point[];
  steam: Point;
  lampGlow: Point;
  sky: Box;
};

export const ROOM_WIDE: RoomLayout = {
  src: "/room/room-wide.webp",
  width: 1672,
  height: 941,
  spots: {
    map: { left: 54, top: 5, width: 38, height: 64 },
    laptop: { left: 16, top: 56, width: 34, height: 40 },
    journal: { left: 48, top: 82, width: 21.5, height: 17 },
    me: { left: 38, top: 19, width: 18, height: 37 },
    coffee: { left: 69.7, top: 76.5, width: 8.4, height: 14 },
    camera: { left: 31, top: 28, width: 5.5, height: 8.5 },
    notebook: { left: 6.5, top: 82, width: 9.6, height: 7 },
    book: { left: 29, top: 40, width: 8.5, height: 19 },
    plants: { left: 86, top: 51, width: 14, height: 49 },
    window: { left: 0, top: 4, width: 13, height: 30 },
    lamp: { left: 15.5, top: 27, width: 10, height: 21 },
  },
  lanterns: [
    { x: 60.4, y: 26.6 },
    { x: 85.4, y: 28.5 },
    { x: 74.2, y: 41.2 },
    { x: 60.4, y: 45.9 },
    { x: 87.8, y: 45.2 },
    { x: 83.6, y: 58.7 },
  ],
  steam: { x: 73.6, y: 75 },
  lampGlow: { x: 20.6, y: 42.5 },
  sky: { left: 0.5, top: 7, width: 13, height: 50 },
};

export const ROOM_TALL: RoomLayout = {
  src: "/room/room-tall.webp",
  width: 1086,
  height: 1448,
  spots: {
    map: { left: 56, top: 19.3, width: 44, height: 40 },
    laptop: { left: 13.8, top: 57.3, width: 50.6, height: 24 },
    journal: { left: 56.6, top: 80.8, width: 30, height: 7.3 },
    me: { left: 43.3, top: 33, width: 30, height: 33 },
    coffee: { left: 83.8, top: 74.6, width: 12.4, height: 7.3 },
    camera: { left: 35, top: 34.2, width: 9.2, height: 4.8 },
    notebook: { left: 2.8, top: 76, width: 14.7, height: 4.2 },
    book: { left: 32, top: 41.5, width: 11, height: 17 },
    plants: { left: 90.7, top: 60.8, width: 9.3, height: 14.5 },
    window: { left: 0, top: 15, width: 15, height: 30 },
    lamp: { left: 14.7, top: 36.6, width: 15.6, height: 14.5 },
  },
  lanterns: [
    { x: 64.9, y: 30 },
    { x: 95.8, y: 32.1 },
    { x: 81.5, y: 40 },
    { x: 98, y: 42.8 },
    { x: 70.4, y: 45.9 },
    { x: 93, y: 52.5 },
  ],
  steam: { x: 88.9, y: 74.5 },
  lampGlow: { x: 23, y: 47.6 },
  sky: { left: 0.5, top: 16, width: 14, height: 40 },
};

/** Label keys in Settings → Room labels (the five main objects). */
export const LABEL_KEYS = ["map", "laptop", "journal", "me", "coffee"] as const;

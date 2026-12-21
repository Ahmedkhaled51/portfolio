import { describe, expect, it } from "vitest";
import { nudgeLantern, pointToLantern } from "@/lib/lantern";

const rect = { left: 100, top: 50, width: 400, height: 200 };

describe("pointToLantern", () => {
  it("maps the centre of the map image to 0.5, 0.5", () => {
    expect(pointToLantern(300, 150, rect)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("clamps points outside the image to its edges", () => {
    expect(pointToLantern(0, 999, rect)).toEqual({ x: 0, y: 1 });
  });

  it("rounds to 4 decimals", () => {
    expect(pointToLantern(100 + 400 / 3, 50, rect)).toEqual({ x: 0.3333, y: 0 });
  });
});

describe("nudgeLantern", () => {
  it("moves by 0.01 and stays inside the image", () => {
    expect(nudgeLantern({ x: 0.5, y: 0.5 }, "ArrowRight")).toEqual({ x: 0.51, y: 0.5 });
    expect(nudgeLantern({ x: 0, y: 0.995 }, "ArrowDown")).toEqual({ x: 0, y: 1 });
    expect(nudgeLantern({ x: 0, y: 0 }, "ArrowLeft")).toEqual({ x: 0, y: 0 });
  });
});

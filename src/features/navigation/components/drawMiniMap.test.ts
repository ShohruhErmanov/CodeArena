import { describe, expect, it } from "vitest";
import { anchorOf, clampToEdge, toMiniMap } from "./drawMiniMap";

const frame = { width: 240, height: 176, x: 100, z: -50, scale: 2 };
const EAST = Math.PI / 2;

describe("mini-map geometry", () => {
  it("shows what lies ahead above the player when the map turns with them", () => {
    const f = { ...frame, yaw: EAST, headingUp: true };
    const a = anchorOf(f);
    const ahead = toMiniMap(f, 120, -50);
    expect(ahead.left).toBeCloseTo(a.left);
    expect(ahead.top).toBeCloseTo(a.top - 40);
    // South is to the right of somebody who looks east.
    expect(toMiniMap(f, 100, -40).left).toBeCloseTo(a.left + 20);
    expect(a.top).toBeGreaterThan(frame.height / 2);
  });
  it("keeps north up, whatever the heading, in the other mode", () => {
    for (const yaw of [0, EAST, 3]) {
      const f = { ...frame, yaw, headingUp: false };
      const north = toMiniMap(f, 100, -60);
      expect(north.left).toBeCloseTo(120);
      expect(north.top).toBeCloseTo(68);
    }
  });
  it("holds a destination far away at the edge, in its direction", () => {
    const f = { ...frame, yaw: 0, headingUp: false };
    expect(clampToEdge(f, toMiniMap(f, 110, -50))).toMatchObject({ left: 140, outside: false });
    const far = clampToEdge(f, toMiniMap(f, 900, -50));
    expect(far.outside).toBe(true);
    expect(far.left).toBeCloseTo(229);
    expect(far.top).toBeCloseTo(88);
  });
});

import { describe, expect, it } from "vitest";
import { LOCATIONS } from "@/features/locations/registry/locations";
import { WORLD_MAP_EXTENT } from "../config/mapStyle";
import { arrowDegrees, clampView, fitScale, MAX_ZOOM, panBy, placeLabels, project, zoomAt } from "./mapView";

const size = { width: 1000, height: 600 };
const whole = clampView({ x: 0, z: 0, scale: 0 }, size);

describe("map view", () => {
  it("can show the whole world and every registered place on the screen", () => {
    expect(whole.scale).toBe(fitScale(size));
    for (const { point } of LOCATIONS) {
      const { left, top } = project(whole, size, point[0], point[1]);
      expect(left).toBeGreaterThan(0);
      expect(left).toBeLessThan(size.width);
      expect(top).toBeGreaterThan(0);
      expect(top).toBeLessThan(size.height);
    }
  });

  it("puts north up and east to the right", () => {
    const centre = project(whole, size, 0, 0);
    expect(project(whole, size, 0, -10).top).toBeLessThan(centre.top);
    expect(project(whole, size, 10, 0).left).toBeGreaterThan(centre.left);
    expect(arrowDegrees(Math.PI)).toBeCloseTo(0);
    expect(arrowDegrees(Math.PI / 2)).toBeCloseTo(90);
  });

  it("keeps the place under the pointer while zooming, within the limits", () => {
    const near = zoomAt(whole, size, 4);
    const pointer = { left: 520, top: 320 };
    const world = { x: near.x + (pointer.left - 500) / near.scale, z: near.z + (pointer.top - 300) / near.scale };
    const zoomed = zoomAt(near, size, 1.5, pointer.left, pointer.top);
    expect(project(zoomed, size, world.x, world.z).left).toBeCloseTo(pointer.left);
    expect(project(zoomed, size, world.x, world.z).top).toBeCloseTo(pointer.top);
    expect(zoomAt(whole, size, 100).scale).toBeCloseTo(whole.scale * MAX_ZOOM);
    expect(zoomAt(whole, size, 0.01)).toEqual(whole);
  });

  it("moves a name above its marker when the place below is taken, and drops it when neither side is free", () => {
    const at = (id: string, left: number, top = 100) => ({ id, left, top, text: "Ten letters" });
    expect(placeLabels([at("a", 100), at("b", 170)], [])).toEqual(new Map([["a", "below"], ["b", "above"]]));
    expect([...placeLabels([at("a", 100), at("b", 150), at("c", 125)], []).keys()]).toEqual(["a", "b"]);
    expect(placeLabels([at("a", 100)], [{ left: 100, top: 130 }]).get("a")).toBe("above");
  });

  it("never drags the city off the screen", () => {
    const far = panBy(zoomAt(whole, size, 4), size, -100_000, 100_000);
    expect(far.x + size.width / 2 / far.scale).toBeCloseTo(WORLD_MAP_EXTENT);
    expect(far.z - size.height / 2 / far.scale).toBeCloseTo(-WORLD_MAP_EXTENT);
  });
});

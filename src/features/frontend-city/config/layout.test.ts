import { describe, expect, it } from "vitest";
import { BUILDINGS } from "@/features/world/config/buildings";
import { boundsOf, SETTING_FOOTPRINTS } from "@/features/world/config/districtSettings";
import { buildCollisionWorld, CITY_PROPS } from "@/features/world/config/worldLayout";
import {
  beaconSlots,
  CONSOLE,
  FRONTEND_BOUNDS,
  frontendColliders,
  LESSON_PLOTS,
  MAX_BEACONS,
  NEIGHBORHOODS,
  type Rect,
} from "./layout";

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const inside = (r: Rect, x: number, z: number) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;

describe("FRONTEND layout", () => {
  it("has one neighborhood per frontend track, with the seeded lesson counts", () => {
    expect(NEIGHBORHOODS.html.lessons).toHaveLength(5);
    expect(NEIGHBORHOODS.css.lessons).toHaveLength(14);
    expect(NEIGHBORHOODS.javascript.lessons).toHaveLength(18);
    for (const n of Object.values(NEIGHBORHOODS)) {
      expect(LESSON_PLOTS.filter((p) => p.neighborhood === n.id).map((p) => p.lesson)).toEqual(n.lessons);
    }
  });

  it("keeps every building and console inside the area, its neighborhood band and clear of the others", () => {
    const solids = frontendColliders().filter((c) => c.kind === "box") as Array<Rect & { id: string }>;
    for (const p of LESSON_PLOTS) {
      expect(inside(FRONTEND_BOUNDS, p.x, p.z), `lesson ${p.lesson}`).toBe(true);
      const band = NEIGHBORHOODS[p.neighborhood].band;
      expect(p.x > band.minX && p.x < band.maxX).toBe(true);
    }
    for (let i = 0; i < solids.length; i++) {
      for (let j = i + 1; j < solids.length; j++) {
        expect(overlaps(solids[i]!, solids[j]!), `${solids[i]!.id} overlaps ${solids[j]!.id}`).toBe(false);
      }
    }
  });

  it("stays clear of the existing buildings and district settings", () => {
    const existing: Rect[] = [
      ...BUILDINGS.map((b) => ({ minX: b.center[0] - b.size[0] / 2, maxX: b.center[0] + b.size[0] / 2, minZ: b.center[1] - b.size[1] / 2, maxZ: b.center[1] + b.size[1] / 2 })),
      ...SETTING_FOOTPRINTS.map(boundsOf),
    ];
    for (const c of frontendColliders()) {
      if (c.kind !== "box") continue;
      for (const r of existing) expect(overlaps(c, r), c.id).toBe(false);
    }
  });

  it("puts every interaction point outside every collider of the world", () => {
    const world = buildCollisionWorld(96);
    for (const p of LESSON_PLOTS) {
      const [x, z] = p.point;
      for (const c of world.colliders) {
        const hit = c.kind === "box" ? inside(c, x, z) : Math.hypot(x - c.x, z - c.z) < c.radius;
        expect(hit, `lesson ${p.lesson} point inside ${c.id}`).toBe(false);
      }
    }
  });

  it("keeps street furniture and the placeholder skyline out of the area", () => {
    const world = buildCollisionWorld(96);
    for (const c of world.colliders) {
      if (!c.id.startsWith("prop-") && !c.id.startsWith("block-")) continue;
      const box: Rect = c.kind === "box" ? c : { minX: c.x - c.radius, maxX: c.x + c.radius, minZ: c.z - c.radius, maxZ: c.z + c.radius };
      expect(overlaps(box, FRONTEND_BOUNDS), c.id).toBe(false);
    }
    for (const p of CITY_PROPS) expect(inside(FRONTEND_BOUNDS, p.x, p.z), `${p.piece} at ${p.x}, ${p.z}`).toBe(false);
  });

  it("adds the FRONTEND colliders to the collision world", () => {
    const ids = buildCollisionWorld(64).colliders.map((c) => c.id);
    expect(ids.filter((id) => id.startsWith("frontend-lesson-"))).toHaveLength(37);
    expect(ids.filter((id) => id.startsWith("frontend-console-"))).toHaveLength(37);
  });

  it("spreads up to three beacons along each console, centred", () => {
    const plot = LESSON_PLOTS[0]!;
    expect(beaconSlots(plot, 0)).toEqual([]);
    expect(beaconSlots(plot, 1)).toEqual([plot.console]);
    const three = beaconSlots(plot, 7);
    expect(three).toHaveLength(MAX_BEACONS);
    for (const [x, z] of three) expect(Math.hypot(x - plot.console[0], z - plot.console[1])).toBeLessThan(CONSOLE.length / 2);
    const mid = three[1]!;
    expect(mid[0]).toBeCloseTo(plot.console[0]);
    expect(mid[1]).toBeCloseTo(plot.console[1]);
  });

  it("points every building's front at its lane", () => {
    for (const p of LESSON_PLOTS) {
      const lane = NEIGHBORHOODS[p.neighborhood].lane;
      const laneX = (lane.minX + lane.maxX) / 2;
      expect(Math.sign(laneX - p.x)).toBe(Math.sign(p.front[0]));
    }
  });
});

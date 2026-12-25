import { describe, expect, it } from "vitest";
import { surfaceAt } from "@/features/world/config/streets";
import { AREA_LOCATIONS, LOCATIONS } from "@/features/locations/registry/locations";
import { inOldCity, surfaceKindAt, waterAt } from "@/features/world/openworld/terrain";
import { samples, type Transport } from "../graph/graph";
import { getNetwork, planRoute } from "./planner";
import type { Route } from "./route";
import { turnBetween } from "./steps";

const from = (x: number, z: number, yaw = 0) => ({ x, z, yaw });
function route(a: ReturnType<typeof from>, x: number, z: number, transport: Transport, closed?: ReadonlySet<string>): Route {
  const outcome = planRoute(a, { x, z }, transport, closed);
  if (!outcome.ok) throw new Error(outcome.reason);
  return outcome.route;
}
const over = (r: Route, x0: number, x1: number, z0: number, z1: number) => samples(r.points, 1).some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
const kinds = (r: Route) => r.steps.map((s) => s.kind);
const dry = (r: Route) => samples(r.points, 1).every(([x, z]) => !waterAt(x, z) || surfaceKindAt(x, z) !== null);
const plaza = from(4, -40, Math.PI);

describe("turns", () => {
  it("counts right as positive for every heading", () => {
    // Heading north (π) and then east (π / 2) is a turn to the right.
    expect(turnBetween(Math.PI, Math.PI / 2)).toBeCloseTo(90);
    expect(turnBetween(0, Math.PI / 2)).toBeCloseTo(-90);
    expect(turnBetween(-Math.PI / 2, Math.PI)).toBeCloseTo(90);
  });
});

describe("by car", () => {
  it("drives a short way in the old city", () => {
    const r = route(from(70, 30, 0), 20, 71, "car");
    expect(r.length).toBeLessThan(130);
    expect(kinds(r)).toEqual(["right", "arrive"]);
  });
  it("drives to the dealership across the river, over the Sunrise Bridge and round the roundabout", () => {
    const r = route(from(60, 0, Math.PI / 2), 402, -325, "car");
    expect(over(r, 285, 300, -6, 6)).toBe(true);
    expect(r.steps[0]).toMatchObject({ kind: "roundabout", exit: 2 });
    expect(kinds(r)).toContain("left");
    expect(r.gap).toBeLessThan(20);
    expect(dry(r)).toBe(true);
  });
  it("stays on the road from any place to any other", () => {
    const places = [...LOCATIONS, ...AREA_LOCATIONS];
    for (const a of places) {
      for (const b of places) {
        if (a === b) continue;
        const r = route(from(...a.point), ...b.point, "car");
        // The first metres lead from the car to the road.
        const onRoad = r.points.slice(1);
        for (const [x, z] of onRoad.length > 1 ? samples(onRoad, 4) : onRoad) {
          const road = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].some(([dx, dz]) => (inOldCity(x, z) ? surfaceAt : surfaceKindAt)(x + dx!, z + dz!) === "road");
          const drive = AREA_LOCATIONS.some((l) => Math.hypot(l.point[0] - x, l.point[1] - z) < 45);
          expect(road || drive, `${a.id} → ${b.id} at ${x.toFixed()}, ${z.toFixed()}`).toBe(true);
        }
      }
    }
  });
  it("does not ask a car that stands across the road to turn around", () => {
    expect(kinds(route(from(0, 23, 0), 78, -30, "car"))).not.toContain("turn-around");
  });
  it("says to turn around when the way begins behind the car", () => {
    expect(kinds(route(from(100, 0, -Math.PI / 2), 160, 0, "car"))[0]).toBe("turn-around");
    expect(kinds(route(from(100, 0, Math.PI / 2), 160, 0, "car"))).toEqual(["arrive"]);
  });
  it("ends at the road when the destination is far from any, and takes another bridge when one is closed", () => {
    const park = route(plaza, -300, 150, "car");
    expect(park.gap).toBeGreaterThan(50);
    const other = route(from(60, 0, Math.PI / 2), 402, -325, "car", new Set(["east-avenue"]));
    expect(over(other, 285, 300, -6, 6)).toBe(false);
    expect(dry(other)).toBe(true);
  });
});

describe("on foot", () => {
  const { footing } = getNetwork();
  it("walks to the park and over its lake by the foot bridge", () => {
    const r = route(plaza, -256, 82, "walk");
    expect(dry(r)).toBe(true);
    const lake = route(from(-344, 92), -344, 212, "walk");
    expect(over(lake, -347, -341, 145, 155)).toBe(true);
    expect(lake.length).toBeLessThan(150);
  });
  it("crosses the river on a foot bridge, never through the water", () => {
    const r = route(from(270, 160), 330, 160, "walk");
    expect(dry(r)).toBe(true);
    expect(over(r, 285, 320, 147, 153)).toBe(true);
  });
  it("passes through no building between any two places", () => {
    const places = [...LOCATIONS, ...AREA_LOCATIONS];
    places.forEach((a, i) => {
      const b = places[(i + 5) % places.length]!;
      const r = route(from(...a.point), ...b.point, "walk");
      expect(Math.hypot(r.end[0] - b.point[0], r.end[1] - b.point[1])).toBeLessThan(6);
      for (const [x, z] of samples(r.points, 1).slice(3, -3)) expect(footing.walled(x, z), `${a.id} → ${b.id} at ${x.toFixed()}, ${z.toFixed()}`).toBe(false);
    });
  });
  it("leads to the shore when a lake was chosen, and nowhere beyond the mountains", () => {
    const lake = route(plaza, 112, -320, "walk");
    expect(waterAt(...lake.end)).toBeNull();
    expect(lake.gap).toBeGreaterThan(5);
    for (const [x, z] of [[800, 0], [0, -900], [NaN, 0]] as const) expect(planRoute(plaza, { x, z }, "walk")).toEqual({ ok: false, reason: "no-ground" });
  });
  it("starts from inside a building, from a bridge and at the edge of the land", () => {
    for (const start of [from(58, 56), from(293, 150), from(530, 0), from(0, 0)]) expect(route(start, 60, 232, "walk").length).toBeGreaterThan(50);
  });
});

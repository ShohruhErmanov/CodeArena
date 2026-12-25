import { describe, expect, it } from "vitest";
import { PRODUCTS, REPAINT, STOPS, VENUES as SERVER_VENUES } from "../backend/src/config/economy";
import { VENUES } from "@/features/economy/venues";
import { AREA_LOCATIONS, LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { planRoute } from "@/features/navigation/route/planner";
import { PAINTS } from "@/features/vehicles/paints";
import { areaAt } from "@/features/world/openworld/areas";

/** The server's jobs and shops against the city they are in. */
type Point = { x: number; z: number };
function gap(a: Point, b: Point, transport: "walk" | "car"): number {
  const outcome = planRoute({ ...a, yaw: 0 }, b, transport);
  return outcome.ok ? outcome.route.gap : Infinity;
}

describe("places of the economy", () => {
  it("are where the server thinks they are, each with a door in its area", () => {
    const places = AREA_LOCATIONS.filter((l) => l.panel === "venue");
    expect(places.map((l) => l.id).sort()).toEqual(Object.keys(SERVER_VENUES).sort());
    expect(Object.keys(VENUES).sort()).toEqual(Object.keys(SERVER_VENUES).sort());
    for (const l of places) {
      const { x, z } = SERVER_VENUES[l.id as keyof typeof SERVER_VENUES];
      expect(l.point).toEqual([x, z]);
      expect(areaAt(x, z), l.id).toBe(l.areaId);
    }
  });
  it("sell everything the server sells, and nothing else", () => {
    expect(Object.values(VENUES).flatMap((v) => v.products).sort()).toEqual(PRODUCTS.map((p) => p.code).sort());
    expect(Object.keys(PAINTS).sort()).toEqual([...REPAINT.colors].sort());
  });
  it("have names for every stop", () => {
    for (const s of STOPS) if (s.place.kind === "location") expect(LOCATIONS_BY_ID.has(s.place.id), s.id).toBe(true);
      else expect(areaAt(s.x, s.z), s.id).toBe(s.place.id);
  });
  it("can all be walked to and driven to, so that no shift is impossible", () => {
    // How near a way ends depends on its goal, so one starting point is enough.
    const start = SERVER_VENUES["taxi-office"];
    for (const goal of [...STOPS, ...Object.values(SERVER_VENUES)].filter((p) => p.x !== start.x)) {
      expect(gap(start, goal, "walk"), `${goal.x}, ${goal.z}`).toBeLessThan(1);
      // Within the 24 metres in which a passenger gets in.
      expect(gap(start, goal, "car"), `${goal.x}, ${goal.z}`).toBeLessThan(20);
    }
  }, 30_000);
});

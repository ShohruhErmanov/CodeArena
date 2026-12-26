import { describe, expect, it } from "vitest";
import { groundHeightAt, resolveCircle, type Collider } from "@/features/character/physics/collision";
import { AREA_LOCATIONS, arrivalOf, INTERACTIVE_LOCATIONS, LOCATIONS, LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { VEHICLES } from "@/features/vehicles/config/vehicles";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { createVehicleState, stepVehicle } from "@/features/vehicles/physics/vehiclePhysics";
import { useDistrictStore } from "../../store/districtStore";
import { buildOpenWorld } from "../../config/worldLayout";
import { areaAt } from "../areas";
import { openLayout } from "../layout";
import { baseHeight, inOldCity, openGroundAt, surfaceKindAt } from "../terrain";
import { keepsClear, lotAt, lotAxes, LOTS, lotPoint } from "./lots";
import { DEALER_SPOTS } from "./dealerSpots";
import { dealershipSites, isCar, showSize } from "./site";

const world = buildOpenWorld(Infinity);
const layout = openLayout();
const sites = dealershipSites();
const spanOf = (c: Collider) =>
  c.kind === "box" ? [c.minX, c.maxX, c.minZ, c.maxZ] as const
  : c.kind === "segment" ? [Math.min(c.ax, c.bx), Math.max(c.ax, c.bx), Math.min(c.az, c.bz), Math.max(c.az, c.bz)] as const
  : [c.x - c.radius, c.x + c.radius, c.z - c.radius, c.z + c.radius] as const;

const pieceOf = (id: string) => (id.includes("-inside-") ? id.replace(/-(-1|0|1)$/, "") : id);

describe("the plots", () => {
  it("lie outside the old city, in different quarters, far from each other", () => {
    expect(LOTS.map((l) => areaAt(l.x, l.z))).toEqual(["business", "shopping", null]);
    for (const l of LOTS) for (const u of [-l.hx, l.hx]) for (const v of [-l.hz, l.hz]) expect(inOldCity(...lotPoint(l, u, v)), l.id).toBe(false);
    for (const [i, a] of LOTS.entries()) for (const b of LOTS.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(200);
  });
  it("turn between the plot's axes and the world's without loss", () => {
    for (const l of LOTS) {
      const [u, v] = lotAxes(l, ...lotPoint(l, 3, -7));
      expect([u, v].map(Math.round)).toEqual([3, -7]);
    }
  });
  it("take no road, building or other thing of the city", () => {
    for (const l of LOTS) {
      for (let u = -l.hx; u <= l.hx; u += 1) for (let v = -l.hz; v <= l.hz; v += 1) expect(surfaceKindAt(...lotPoint(l, u, v)), `${l.id} ${u} ${v}`).toBeNull();
    }
    const own = new Set(sites.flatMap((s) => s.colliders.map((c) => c.id)));
    for (const c of layout.colliders) {
      if (own.has(c.id)) continue;
      const [minX, maxX, minZ, maxZ] = spanOf(c);
      for (const l of LOTS) {
        const [a, b] = [lotPoint(l, -l.hx, -l.hz), lotPoint(l, l.hx, l.hz)];
        const apart = maxX <= Math.min(a[0], b[0]) || minX >= Math.max(a[0], b[0]) || maxZ <= Math.min(a[1], b[1]) || minZ >= Math.max(a[1], b[1]);
        expect(apart, `${c.id} on ${l.id}`).toBe(true);
      }
    }
    for (const p of [...layout.props, ...layout.plants, ...layout.seasonal.trees]) expect(keepsClear(p.x, p.z, 0), JSON.stringify(p)).toBe(false);
  });
  it("are paved and nearly level", () => {
    for (const l of LOTS) {
      let [low, high] = [Infinity, -Infinity];
      for (let u = -l.hx; u <= l.hx; u += 2) for (let v = -l.hz; v <= l.hz; v += 2) {
        const [x, z] = lotPoint(l, u, v);
        expect(lotAt(x, z)).toBe(l);
        expect(openGroundAt(x, z)).toBeGreaterThan(baseHeight(x, z));
        low = Math.min(low, openGroundAt(x, z));
        high = Math.max(high, openGroundAt(x, z));
      }
      expect(high - low, l.id).toBeLessThan(0.8);
    }
  });
});

describe("what stands on them", () => {
  it("stays on its plot and never stands in something else", () => {
    for (const site of sites) {
      const cars = site.items.filter((i) => /^(bmw-(x5|m2|m3-e36)|mercedes-(amg-gt|300-sl|g-class)|chevrolet-[a-z]+)$/.test(i.piece));
      expect(cars.length).toBeGreaterThanOrEqual(4);
      expect(site.places).toBeGreaterThanOrEqual(14);
      for (const c of site.colliders) {
        const [minX, maxX, minZ, maxZ] = spanOf(c);
        for (const x of [minX, maxX]) for (const z of [minZ, maxZ]) {
          const [u, v] = lotAxes(site.lot, x, z);
          expect(Math.abs(u), c.id).toBeLessThanOrEqual(site.lot.hx + 0.6);
          expect(Math.abs(v), c.id).toBeLessThanOrEqual(site.lot.hz + 0.1);
        }
      }
      // The ceiling and the doorway are there for the camera alone.
      const upright = site.colliders.filter((c) => !/stand-|bed-|hedge|show-|pylon|-ceiling|-doorway/.test(c.id));
      for (const [i, a] of upright.entries()) for (const b of upright.slice(i + 1)) {
        // A car is a row of rounds; the managers sit in their chairs.
        if ([a.id, b.id].some((id) => id.endsWith("-manager")) || pieceOf(a.id) === pieceOf(b.id)) continue;
        const [p, q] = [spanOf(a), spanOf(b)];
        expect(Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 0.05 && Math.min(p[3], q[3]) - Math.max(p[2], q[2]) > 0.05, `${a.id} in ${b.id}`).toBe(false);
      }
    }
  });
  it("shows only its own brand, and buildings that differ", () => {
    const [mercedes, bmw, chevrolet] = sites.map((s) => new Set(s.items.map((i) => i.piece)));
    expect([...mercedes!].filter((p) => bmw!.has(p))).toEqual([]);
    expect([...chevrolet!].filter((p) => bmw!.has(p) || mercedes!.has(p))).toEqual([]);
    expect([...chevrolet!]).toEqual(expect.arrayContaining(["showroom-chevrolet", "chevrolet-cobalt", "chevrolet-onix", "chevrolet-damas", "logo-chevrolet", "logo-uzauto", "pylon-chevrolet"]));
    expect([...mercedes!]).toEqual(expect.arrayContaining(["showroom-mercedes", "mercedes-amg-gt", "mercedes-300-sl", "mercedes-g-class", "logo-star", "logo-mercedes", "pylon-mercedes"]));
    expect([...bmw!]).toEqual(expect.arrayContaining(["showroom-bmw", "bmw-x5", "logo-bmw", "pylon-bmw"]));
    expect(showSize("showroom-mercedes")).not.toEqual(showSize("showroom-bmw"));
  });
});

describe("the dealer's cars", () => {
  it("are all cars of the brand, none of the plain cars of the decoration", () => {
    for (const { lot, items, decor, places, free } of sites) {
      expect(decor.filter((d) => d.piece.startsWith("car")), lot.id).toEqual([]);
      const cars = items.filter((i) => isCar(i.piece));
      expect(cars.every((c) => c.piece.startsWith(lot.maker) && c.paint), lot.id).toBe(true);
      expect(cars.length, lot.id).toBeGreaterThan(places - free.length);
    }
  });
  it("belong to the dealer and are no vehicles that anybody could enter", () => {
    const vehicles = getVehicleRuntimes();
    for (const { items } of sites) for (const c of items.filter((i) => isCar(i.piece))) {
      expect(c.owner).toBe("dealership");
      expect(vehicles.some((v) => Math.hypot(v.state.x - c.x, v.state.z - c.z) < 4), `${c.piece} ${c.x} ${c.z}`).toBe(false);
    }
  });
  it("keep the parking places that were free before", () => {
    expect(sites.map((s) => s.free.length)).toEqual([8, 13, 15]);
  });
});

describe("ways in", () => {
  it("lets a car turn in from the road and reach the parking places", () => {
    for (const { lot } of sites) {
      const [x, z] = lotPoint(lot, 0, lot.hz + lot.drive.toRoad + 2);
      const car = createVehicleState(x, z, lot.yaw + Math.PI, groundHeightAt(world, x, z));
      let hit = false;
      let v = Infinity;
      for (let i = 0; i < 60 * 20 && v > lot.hz - 5; i += 1) {
        hit ||= stepVehicle(car, { throttle: 0.35, steer: 0, handbrake: false }, VEHICLES[0]!, 1 / 60, world, (px, pz) => groundHeightAt(world, px, pz)).collided;
        v = lotAxes(lot, car.x, car.z)[1];
      }
      expect(hit, lot.id).toBe(false);
      expect(v, lot.id).toBeLessThanOrEqual(lot.hz - 5);
    }
  });
  it("lets a walker in through the door, to everybody of the staff and every car, but not through the glass", () => {
    const RADIUS = 0.35;
    for (const { lot, door, inside, inWorld } of sites) {
      const free = (x: number, z: number) => {
        const at = resolveCircle(world, x, z, RADIUS, groundHeightAt(world, x, z), 0.35);
        return Math.hypot(at.x - x, at.z - z) < 0.02;
      };
      // A search over the plot, starting on the pavement.
      const STEP = 0.4;
      const reached = (closed: boolean) => {
        const key = (i: number, k: number) => `${i},${k}`;
        const open: [number, number][] = [[0, Math.round((lot.hz + lot.drive.paved + 1) / STEP)]];
        const seen = new Set(open.map(([i, k]) => key(i, k)));
        const points: [number, number][] = [];
        while (open.length > 0) {
          const [i, k] = open.shift()!;
          for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const next: [number, number] = [i + a, k + b];
            const at = lotPoint(lot, next[0] * STEP, next[1] * STEP);
            if (seen.has(key(...next)) || Math.abs(next[0] * STEP) > lot.hx || next[1] * STEP < -lot.hz || !free(...at)) continue;
            if (closed && Math.hypot(at[0] - inWorld(inside.door.x, inside.door.z)[0], at[1] - inWorld(inside.door.x, inside.door.z)[1]) < 1.6) continue;
            seen.add(key(...next));
            open.push(next);
            points.push(at);
          }
        }
        return (x: number, z: number, near: number) => points.some((p) => Math.hypot(p[0] - x, p[1] - z) < near);
      };
      const walk = reached(false);
      expect(walk(...door, 0.6), lot.id).toBe(true);
      for (const spot of DEALER_SPOTS.filter((s) => s.brand === lot.brand)) expect(walk(spot.point[0], spot.point[1], spot.radius), spot.id).toBe(true);
      // With the doorway shut nobody gets in.
      const outside = reached(true);
      expect(outside(...door, 2.5), lot.id).toBe(true);
      for (const { talk, id } of inside.staff) expect(outside(...inWorld(...talk), 1), id).toBe(false);
    }
  }, 30_000);
});

describe("as places", () => {
  it("are registered with their door, apart from the places of the old city", () => {
    const dealers = AREA_LOCATIONS.filter((l) => l.panel === "dealership");
    expect(dealers.map((l) => l.id)).toEqual(LOTS.map((l) => l.id));
    for (const l of dealers) {
      expect(LOCATIONS_BY_ID.get(l.id)).toBe(l);
      expect(INTERACTIVE_LOCATIONS).toContain(l);
      expect(LOCATIONS.some((o) => o.id === l.id)).toBe(false);
      // The Chevrolet dealership stands across the ring road from its quarter.
      expect([l.areaId, null]).toContain(areaAt(...l.point));
    }
  });
  it("takes a traveller to the door, looking at it", () => {
    for (const { lot, door } of sites) {
      const { areaId } = AREA_LOCATIONS.find((l) => l.id === lot.id)!;
      useDistrictStore.getState().requestAreaTravel(areaId, lot.id);
      const { point, yaw } = arrivalOf(useDistrictStore.getState().consumeTravel()!);
      expect(point).toEqual(door);
      const [, v] = lotAxes(lot, point[0] + Math.sin(yaw), point[1] + Math.cos(yaw));
      expect(v).toBeLessThan(lotAxes(lot, ...door)[1]);
      const at = resolveCircle(world, point[0], point[1], 0.35, groundHeightAt(world, ...point), 0.35);
      expect(Math.hypot(at.x - point[0], at.z - point[1]), lot.id).toBeLessThan(0.02);
    }
  });
});

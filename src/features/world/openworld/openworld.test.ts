import { describe, expect, it } from "vitest";
import { collidersIn, groundHeightAt, resolveCircle, type Collider, type CollisionWorld } from "@/features/character/physics/collision";
import { VEHICLES } from "@/features/vehicles/config/vehicles";
import { createVehicleState, stepVehicle } from "@/features/vehicles/physics/vehiclePhysics";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { buildCollisionWorld, buildOpenWorld } from "../config/worldLayout";
import { AREA_ORDER, AREAS, areaAt } from "./areas";
import { openLayout } from "./layout";
import { CITY_EDGE, COURTS, LAKES, PERIMETER, RIVER, riverX, ROADS, ROUNDABOUTS, SQUARES, VEHICLE_BRIDGES } from "./plan";
import { baseHeight, carveAt, inOldCity, landHeight, openGroundAt, outside, SEGMENTS, surfaceKindAt, waterAt } from "./terrain";

const world = buildOpenWorld(Infinity);
const radius = 0.35;

/** Every place a body can reach on foot from a start, on a 2 m grid, with the real collision code. */
function reachable(from: readonly [number, number]): Set<string> {
  const step = 2;
  const key = (i: number, k: number) => `${i},${k}`;
  const start: [number, number] = [Math.round(from[0] / step), Math.round(from[1] / step)];
  const seen = new Set([key(...start)]);
  const queue = [start];
  while (queue.length > 0) {
    const [i, k] = queue.pop()!;
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const id = key(i + di, k + dk);
      if (seen.has(id)) continue;
      // Quarter steps: a barrier is thinner than the grid.
      const free = [0.25, 0.5, 0.75, 1].every((t) => {
        const [x, z] = [(i + di * t) * step, (k + dk * t) * step];
        const at = resolveCircle(world, x, z, radius, groundHeightAt(world, x, z), 0.35);
        return Math.hypot(at.x - x, at.z - z) < 0.05;
      });
      if (!free) continue;
      seen.add(id);
      queue.push([i + di, k + dk]);
    }
  }
  return seen;
}

describe("the land", () => {
  it("leaves the old city flat, and meets it without a step", () => {
    for (let t = -CITY_EDGE; t <= CITY_EDGE; t += 7) {
      for (const [x, z] of [[t, CITY_EDGE], [t, -CITY_EDGE], [CITY_EDGE, t], [-CITY_EDGE, t]] as const) {
        expect(openGroundAt(x, z)).toBe(0);
        expect(Math.abs(landHeight(x * 1.002, z * 1.002))).toBeLessThan(0.01);
      }
    }
  });
  it("keeps every road gentle enough to drive", () => {
    for (const s of SEGMENTS) {
      if (s.road.kind === "path") continue;
      const steps = Math.ceil(s.length / 6);
      for (let i = 0; i < steps; i += 1) {
        const at = (t: number) => baseHeight(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t);
        expect(Math.abs(at((i + 1) / steps) - at(i / steps)) / (s.length / steps), s.road.id).toBeLessThan(0.09);
      }
    }
  });
  it("puts no road under water, except where it crosses on a bridge", () => {
    for (const s of SEGMENTS) {
      if (s.road.arch) continue;
      const wet = waterAt(...s.a);
      if (wet) expect([s.road.id, openGroundAt(...s.a) > wet.level + 1]).toEqual([s.road.id, true]);
      if (s.road.kind === "path") expect([s.road.id, s.a, carveAt(...s.a) < 0.4]).toEqual([s.road.id, s.a, true]);
    }
  });
  it("has water in the river and in every lake", () => {
    expect(waterAt(riverX(60), 60)?.level).toBe(RIVER.level);
    for (const lake of LAKES) expect(waterAt(lake.x, lake.z)?.id).toBe(lake.id);
  });
});

describe("what stands on it", () => {
  const { blocks, props, towers } = openLayout();
  it("keeps buildings off roads, water and the old city", () => {
    for (const b of blocks) {
      for (const dx of [-0.5, 0, 0.5]) for (const dz of [-0.5, 0, 0.5]) {
        const [x, z] = [b.x + dx * b.width, b.z + dz * b.depth];
        expect([b.id, surfaceKindAt(x, z), inOldCity(x, z), carveAt(x, z) < 0.1]).toEqual([b.id, null, false, true]);
      }
    }
  });
  it("fills every built quarter", () => {
    for (const area of ["residential", "waterfront", "business", "shopping", "suburb"] as const) expect([area, blocks.filter((b) => b.area === area).length > 15]).toEqual([area, true]);
    expect(towers.length).toBeGreaterThan(5);
  });
  it("puts nothing solid on a carriageway", () => {
    for (const p of props) expect([p.piece, p.x, p.z, surfaceKindAt(p.x, p.z) === "road"]).toEqual([p.piece, p.x, p.z, false]);
  });
  it("composes every quarter from its own pieces, and leaves little out", () => {
    const { decor } = openLayout();
    const inArea = (id: string) => new Set(decor.items.filter((i) => areaAt(i.x, i.z) === id).map((i) => i.piece));
    expect([...inArea("central-park")]).toEqual(expect.arrayContaining(["park-gate", "fountain-grand", "gazebo", "swing", "slide", "statue-horse", "tree-willow", "dock", "rowboat"]));
    expect([...inArea("mirror-lake")]).toEqual(expect.arrayContaining(["waterfall", "gazebo-white", "sailboat"]));
    expect([...inArea("residential")]).toEqual(expect.arrayContaining(["basketball-court", "tennis-court", "climbing-frame", "car"]));
    expect([...inArea("shopping")]).toEqual(expect.arrayContaining(["fountain-pool", "market-stand", "cafe-table", "menu-board"]));
    expect([...inArea("business")]).toEqual(expect.arrayContaining(["fountain-round", "bench-modern", "food-truck"]));
    expect([...inArea("suburb")]).toEqual(expect.arrayContaining(["mailbox", "picket-fence"]));
    expect(decor.items.some((i) => i.piece === "dock-long")).toBe(true);
    // The small gardens on the lawns take what room there is; the composed scenes nearly always fit.
    expect(decor.skipped.length).toBeLessThan(decor.items.length * 0.2);
  });
  it("keeps decoration off the carriageways, and only boats, stages and birds on the water", () => {
    for (const { piece, x, z, afloat } of openLayout().decor.items) {
      if (ROUNDABOUTS.some((r) => Math.hypot(r.x - x, r.z - z) < r.island)) continue;
      expect([piece, x, z, surfaceKindAt(x, z) === "road"]).toEqual([piece, x, z, false]);
      if (!afloat) expect([piece, x, z, waterAt(x, z) === null || piece === "reeds" || piece === "rock"]).toEqual([piece, x, z, true]);
    }
  });
  it("gives every new area an entry with room to stand, inside that area", () => {
    for (const id of AREA_ORDER) {
      const [x, z] = AREAS[id].entry;
      expect(areaAt(x, z)).toBe(id);
      expect([id, resolveCircle(world, x, z, 0.6, groundHeightAt(world, x, z), 0.35).collided]).toEqual([id, false]);
    }
  });
});

describe("moving through it", () => {
  const seen = reachable(DISTRICTS[DISTRICT_ORDER[0]!].navigation.entryPoint);
  const cells = [...seen].map((id) => id.split(",").map((v) => Number(v) * 2) as [number, number]);
  const near = (x: number, z: number) => cells.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 4);

  it("cannot be left, and nobody can walk into deep water", () => {
    const furthest = cells.reduce((most, [x, z]) => Math.max(most, outside(PERIMETER, x, z)), -Infinity);
    expect(furthest).toBeLessThan(0);
    const swimmers = cells.filter(([x, z]) => {
      const water = waterAt(x, z);
      return water !== null && openGroundAt(x, z) < water.level - 0.3;
    });
    expect(swimmers).toEqual([]);
  });
  it("lets the player reach every new area on foot from the old city, over the river too", () => {
    for (const id of AREA_ORDER) expect([id, near(...AREAS[id].entry)]).toEqual([id, true]);
    for (const road of ROADS) {
      const [x, z] = road.points[Math.floor(road.points.length / 2)]!;
      // Islands and fountains stand in the way there.
      if (ROUNDABOUTS.every((r) => Math.hypot(r.x - x, r.z - z) > r.road) && SQUARES.every((s) => Math.hypot(s.x - x, s.z - z) > 4)) expect([road.id, near(x, z)]).toEqual([road.id, true]);
    }
  });
  it("lets the player into every square, every court and through the park gate", () => {
    const within = (x: number, z: number, reach: number) => cells.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < reach);
    // The middle of a square may hold its fountain.
    for (const { id, x, z, radius: size } of SQUARES) expect([id, within(x, z, size * 0.7)]).toEqual([id, true]);
    for (const { piece, x, z } of COURTS) expect([piece, within(x, z, 5)]).toEqual([piece, true]);
    const gate = openLayout().decor.items.find((i) => i.piece === "park-gate")!;
    expect(within(gate.x, gate.z, 1.5)).toBe(true);
  });
  it.each(VEHICLE_BRIDGES)("lets a car drive over $id in both directions", ({ x, z }) => {
    for (const way of [1, -1]) {
      const car = createVehicleState(x - way * 62, z + way * 2.7, (way * Math.PI) / 2);
      car.speed = 14;
      let lowest = Infinity;
      for (let i = 0; i < 60 * 9; i += 1) {
        // Holds the lane as a driver would.
        const off = (car.z - (z + way * 2.7)) * way;
        const heading = Math.atan2(Math.sin(car.yaw - (way * Math.PI) / 2), Math.cos(car.yaw - (way * Math.PI) / 2));
        const steer = Math.max(-1, Math.min(1, off * 0.12 - heading * 1.8));
        const { collided } = stepVehicle(car, { throttle: 0.4, steer, handbrake: false }, VEHICLES[0]!, 1 / 60, world, (px, pz) => groundHeightAt(world, px, pz));
        expect([car.x, car.z, collided]).toEqual([car.x, car.z, false]);
        lowest = Math.min(lowest, car.y);
        if ((car.x - x) * way > 60) break;
      }
      expect((car.x - x) * way).toBeGreaterThan(60);
      expect(lowest).toBeGreaterThan(-1);
    }
  });
});

describe("traffic lights", () => {
  it("stand on the pavement at junctions, facing the traffic that comes, and not at roundabouts", () => {
    const lights = openLayout().props.filter((p) => p.piece === "Traffic_Light");
    expect(lights.length).toBeGreaterThan(20);
    for (const { x, z, yaw } of lights) {
      expect(surfaceKindAt(x, z)).toBe("walk");
      expect(ROUNDABOUTS.every((r) => Math.hypot(r.x - x, r.z - z) > r.walk)).toBe(true);
      // The road is to the left of a driver who looks at the light.
      expect(surfaceKindAt(x - Math.cos(yaw) * 1.5, z + Math.sin(yaw) * 1.5)).toBe("road");
    }
  });
});

describe("collision index", () => {
  it("finds exactly what a search through everything finds", () => {
    const plain = (w: CollisionWorld, x: number, z: number): Collider[] => w.colliders.filter((c) => resolveCircle({ ...w, colliders: [c] }, x, z, radius, 0, 0.35).collided);
    for (let i = 0; i < 400; i += 1) {
      const [x, z] = [((i * 97.3) % 900) - 440, ((i * 53.9) % 900) - 450];
      const found = new Set(collidersIn(world, x - 2, x + 2, z - 2, z + 2));
      expect(plain(world, x, z).every((c) => found.has(c))).toBe(true);
    }
  });
  it("keeps every collider of the old city", () => {
    const ids = new Set(world.colliders.map((c) => c.id));
    expect(buildCollisionWorld(Infinity).colliders.every((c) => ids.has(c.id))).toBe(true);
  });
});

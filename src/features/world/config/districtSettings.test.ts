import { describe, expect, it } from "vitest";
import { resolveCircle } from "@/features/character/physics/collision";
import { LOCATIONS } from "@/features/locations/registry/locations";
import { BUILDINGS } from "./buildings";
import { DISTRICT_ORDER, DISTRICTS, isInsideBounds } from "./districts";
import { boundsOf, DISTRICT_COURTS, DISTRICT_PROPS, hasSetting, onDistrictPaving, SETTING_FOOTPRINTS, SETTING_IDS, settingItems } from "./districtSettings";
import { pavingHeightAt, surfaceAt } from "./streets";
import { buildCollisionWorld, CITY_PROPS, cityBlocksFor } from "./worldLayout";

const PLAYER_RADIUS = 0.35;
const world = buildCollisionWorld(96);
const blocked = (x: number, z: number) => resolveCircle(world, x, z, PLAYER_RADIUS, 0, 0.4).collided;

describe("district settings", () => {
  it("gives all six Blender-made districts their own items; the Backend District draws its own", () => {
    expect([...SETTING_IDS].sort()).toEqual(DISTRICT_ORDER.filter(hasSetting).sort());
    expect(hasSetting("backend")).toBe(false);
    const kinds = SETTING_IDS.map((id) => new Set(settingItems(id).map((i) => i.type)));
    for (const own of kinds) {
      expect(own.size).toBeGreaterThanOrEqual(4);
      // At least half of what stands in a district is found nowhere else.
      const unique = [...own].filter((type) => kinds.filter((k) => k.has(type)).length === 1);
      expect(unique.length * 2, [...own].join()).toBeGreaterThanOrEqual(own.size);
    }
  });

  it("keeps every item in its own district", () => {
    for (const id of SETTING_IDS) {
      for (const item of settingItems(id)) expect(isInsideBounds(DISTRICTS[id].bounds, item.x, item.z), `${id}: ${item.type}`).toBe(true);
    }
  });

  it("keeps solid items off roads and out of buildings, city blocks and each other's way", () => {
    const solids = [
      ...BUILDINGS.map((b) => ({ id: b.id, minX: b.center[0] - b.size[0] / 2, maxX: b.center[0] + b.size[0] / 2, minZ: b.center[1] - b.size[1] / 2, maxZ: b.center[1] + b.size[1] / 2 })),
      ...cityBlocksFor(Infinity).map((b) => ({ id: "block", minX: b.x - b.width / 2, maxX: b.x + b.width / 2, minZ: b.z - b.depth / 2, maxZ: b.z + b.depth / 2 })),
    ];
    for (const f of SETTING_FOOTPRINTS) {
      const r = boundsOf(f);
      const where = `${f.x.toFixed(1)}, ${f.z.toFixed(1)}`;
      for (const [x, z] of [[r.minX, r.minZ], [r.maxX, r.minZ], [r.minX, r.maxZ], [r.maxX, r.maxZ], [f.x, f.z]] as const) {
        if (Math.hypot(x, z) > 24) expect(surfaceAt(x, z), where).not.toBe("road");
      }
      const arena = BUILDINGS.find((b) => b.round)!;
      for (const s of solids) {
        if (s.id === arena.id) continue;
        expect(r.maxX > s.minX && r.minX < s.maxX && r.maxZ > s.minZ && r.minZ < s.maxZ, `${where} in ${s.id}`).toBe(false);
      }
      expect(Math.hypot(f.x - arena.center[0], f.z - arena.center[1])).toBeGreaterThan(arena.size[0] / 2 + 0.3);
    }
  });

  it("keeps the skyline off the courts", () => {
    for (const b of cityBlocksFor(Infinity)) {
      for (const r of DISTRICT_COURTS) {
        expect(b.x + b.width / 2 > r.minX && b.x - b.width / 2 < r.maxX && b.z + b.depth / 2 > r.minZ && b.z - b.depth / 2 < r.maxZ).toBe(false);
      }
    }
  });

  it("places every tree, lamp and planter of the layout", () => {
    for (const p of DISTRICT_PROPS) {
      expect(CITY_PROPS.some((c) => c.piece === p.piece && Math.hypot(c.x - p.x, c.z - p.z) < 0.01), `${p.piece} at ${p.x}, ${p.z}`).toBe(true);
    }
  });

  it("reports district paving below the street pavement, so overlaps stay hidden", () => {
    expect(onDistrictPaving(42, 42)).toBe(true);
    expect(pavingHeightAt(42, 42)).toBeGreaterThan(0);
    expect(pavingHeightAt(42, 42)).toBeLessThan(pavingHeightAt(6, 60));
    expect(onDistrictPaving(30, 45)).toBe(false);
  });

  it("leaves the first metres of every arrival free", () => {
    for (const id of DISTRICT_ORDER) {
      const { entryPoint: [x, z], entryYaw } = DISTRICTS[id].navigation;
      for (let d = 0; d <= 4; d += 0.5) expect(blocked(x + Math.sin(entryYaw) * d, z + Math.cos(entryYaw) * d), `${id} after ${d} m`).toBe(false);
    }
  });

  it("lets the player walk from each arrival point to every door of the district", () => {
    const STEP = 0.75;
    for (const id of DISTRICT_ORDER) {
      const [sx, sz] = DISTRICTS[id].navigation.entryPoint;
      const doors = LOCATIONS.filter((l) => BUILDINGS.some((b) => b.districtId === id && b.id === l.buildingId));
      expect(doors.length, id).toBeGreaterThan(0);
      const seen = new Set<string>();
      const queue: [number, number][] = [[0, 0]];
      seen.add("0,0");
      const open = new Set(doors.map((d) => d.id));
      while (queue.length && open.size) {
        const [i, j] = queue.shift()!;
        const x = sx + i * STEP;
        const z = sz + j * STEP;
        for (const d of doors) if (Math.hypot(d.point[0] - x, d.point[1] - z) < 1) open.delete(d.id);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const key = `${i + di},${j + dj}`;
          if (seen.has(key) || Math.hypot(i + di, j + dj) * STEP > 90) continue;
          seen.add(key);
          if (!blocked(sx + (i + di) * STEP, sz + (j + dj) * STEP)) queue.push([i + di, j + dj]);
        }
      }
      expect([...open], `${id}: unreachable doors`).toEqual([]);
    }
  }, 20_000); // about 4 s alone, more while the whole suite runs
});

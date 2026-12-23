import { describe, expect, it } from "vitest";
import { LOCATIONS } from "@/features/locations/registry/locations";
import { BUILDING_RECTS, CAMPUS_SOLIDS, COURTYARDS, DOOR_AISLE } from "./backendCampus";
import { BACKEND_BOUNDS, BACKEND_SOLIDS, footprintOf, onBackendPaving, PIECE_SIZE, type Rect } from "./backendDistrict";
import { getBuilding } from "./buildings";
import { surfaceAt } from "./streets";
import { buildCollisionWorld, CITY_PROPS } from "./worldLayout";

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const placements = COURTYARDS.flatMap((yard) => yard.placements);

describe("Backend campus", () => {
  it("stands on the district's own paving, inside its bounds and off every road", () => {
    for (const s of CAMPUS_SOLIDS) {
      expect(s.minX >= BACKEND_BOUNDS.minX && s.maxX <= BACKEND_BOUNDS.maxX && s.minZ >= BACKEND_BOUNDS.minZ && s.maxZ <= BACKEND_BOUNDS.maxZ, s.id).toBe(true);
      for (const [x, z] of [[s.minX, s.minZ], [s.maxX, s.minZ], [s.minX, s.maxZ], [s.maxX, s.maxZ]] as const) {
        expect(onBackendPaving(x, z), `${s.id} at ${x}, ${z}`).toBe(true);
        expect(surfaceAt(x, z), s.id).toBe("walk");
      }
    }
  });

  it("never puts a piece into a building, a lamp, a tree, the city's furniture or another piece", () => {
    const props = CITY_PROPS.filter((p) => p.piece !== "Grass").map((p) => ({ id: p.piece, minX: p.x - 0.3, maxX: p.x + 0.3, minZ: p.z - 0.3, maxZ: p.z + 0.3 }));
    CAMPUS_SOLIDS.forEach((s, i) => {
      for (const b of BUILDING_RECTS) expect(overlaps(s, b), `${s.id} in a building`).toBe(false);
      for (const other of [...BACKEND_SOLIDS, ...props, ...CAMPUS_SOLIDS.slice(i + 1)]) expect(overlaps(s, other), `${s.id} and ${other.id}`).toBe(false);
    });
  });

  it("keeps the ways to both doors free, from the wall to the street", () => {
    for (const [id, street] of [["nodejs-building", -75.4], ["expressjs-building", -44.6]] as const) {
      const b = getBuilding(id);
      const aisle = { minX: b.center[0] - DOOR_AISLE + 0.4, maxX: b.center[0] + DOOR_AISLE - 0.4, minZ: b.center[1] + b.size[1] / 2, maxZ: street };
      expect(CAMPUS_SOLIDS.filter((s) => overlaps(s, aisle)).map((s) => s.id), id).toEqual([]);
      const { point } = LOCATIONS.find((l) => l.buildingId === id)!;
      expect(CAMPUS_SOLIDS.some((s) => Math.hypot(Math.max(s.minX - point[0], 0, point[0] - s.maxX), Math.max(s.minZ - point[1], 0, point[1] - s.maxZ)) < 1)).toBe(false);
    }
  });

  it("lets the camera look over its solids and gives the player a collider for each", () => {
    const colliders = buildCollisionWorld(0).colliders.filter((c) => c.id.startsWith("backend-campus-"));
    expect(colliders).toHaveLength(CAMPUS_SOLIDS.length);
    expect(new Set(colliders.map((c) => c.id)).size).toBe(colliders.length);
    expect(colliders.every((c) => c.seeThrough)).toBe(true);
  });

  it("gives the two technology courtyards looks of their own", () => {
    const pieces = (id: string) => new Set(COURTYARDS.find((y) => y.id === id)!.placements.map((p) => p.piece));
    expect(pieces("node").has("orbit-sculpture") && !pieces("express").has("orbit-sculpture")).toBe(true);
    expect(pieces("express").has("helix-sculpture") && !pieces("node").has("helix-sculpture")).toBe(true);
    expect(new Set(["node", "express"].map((id) => COURTYARDS.find((y) => y.id === id)!.color)).size).toBe(2);
  });

  it("only places known pieces, near the middle of their courtyard", () => {
    for (const p of placements) expect(PIECE_SIZE[p.piece], p.piece).toBeDefined();
    for (const yard of COURTYARDS) for (const p of yard.placements) expect(Math.hypot(p.x - yard.center[0], p.z - yard.center[1]), `${yard.id} ${p.piece}`).toBeLessThan(16);
    expect(placements.every((p) => footprintOf(p).every((v) => v > 0))).toBe(true);
  });
});

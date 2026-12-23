import { describe, expect, it } from "vitest";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { areaPath } from "@/features/practice/area/areas";
import { BACKEND_BOUNDS, BACKEND_BUILDINGS, BACKEND_PAVING, BACKEND_PROPS, BACKEND_ROOFS, BACKEND_SOLIDS, footprintOf, type Rect } from "./backendDistrict";
import { getBuilding } from "./buildings";
import { DISTRICTS, districtAt } from "./districts";
import { surfaceAt } from "./streets";
import { cityBlocksFor } from "./worldLayout";

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const rectOf = (x: number, z: number, [w, d]: readonly [number, number]): Rect => ({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });

describe("Backend District", () => {
  it("is a district of its own on the northern boulevard, between Learning and Tech", () => {
    expect(DISTRICTS.backend.status).toBe("active");
    expect(districtAt(0, -84)).toBe("backend");
    expect(districtAt(-40, -84)).toBe("learning");
    expect(districtAt(40, -84)).toBe("tech");
    expect(DISTRICTS.backend.buildingIds).toEqual(["nodejs-building", "expressjs-building"]);
  });

  it("keeps every building and piece of furniture inside the district, off the avenue and off the roads", () => {
    for (const p of [...BACKEND_BUILDINGS, ...BACKEND_PROPS]) {
      const r = rectOf(p.x, p.z, footprintOf(p));
      const where = `${p.piece} at ${p.x}, ${p.z}`;
      expect(r.minX >= BACKEND_BOUNDS.minX && r.maxX <= BACKEND_BOUNDS.maxX && r.minZ >= BACKEND_BOUNDS.minZ && r.maxZ <= BACKEND_BOUNDS.maxZ, where).toBe(true);
      expect(Math.min(Math.abs(r.minX), Math.abs(r.maxX)) > 8 && Math.sign(r.minX) === Math.sign(r.maxX), where).toBe(true);
      for (const [x, z] of [[r.minX, r.minZ], [r.maxX, r.minZ], [r.minX, r.maxZ], [r.maxX, r.maxZ], [p.x, p.z]] as const) {
        expect(surfaceAt(x, z), where).not.toBe("road");
      }
    }
  });

  it("never puts two solid things in one place", () => {
    const towers = ["nodejs-building", "expressjs-building"].map(getBuilding);
    const all = [...towers.map((t) => ({ id: t.id, ...rectOf(t.center[0], t.center[1], t.size) })), ...BACKEND_SOLIDS.filter((s) => s.height > 2.5 || s.id.includes("bench"))];
    for (let i = 0; i < all.length; i += 1) {
      for (let j = i + 1; j < all.length; j += 1) expect(overlaps(all[i]!, all[j]!), `${all[i]!.id} and ${all[j]!.id}`).toBe(false);
    }
  });

  it("replaces the placeholder blocks that stood there", () => {
    for (const b of cityBlocksFor(Infinity)) expect(overlaps(rectOf(b.x, b.z, [b.width, b.depth]), BACKEND_BOUNDS), `${b.x}, ${b.z}`).toBe(false);
  });

  it("paves the plots for walking and keeps the towers' roofs for the birds", () => {
    for (const r of BACKEND_PAVING) expect(surfaceAt((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2)).toBe("walk");
    expect(BACKEND_ROOFS.length).toBe(BACKEND_BUILDINGS.length - 2);
  });

  it("makes the Node.js Building the door to the Backend practice", () => {
    const tower = getBuilding("nodejs-building");
    expect(tower.height).toBeGreaterThan(40);
    expect(tower.assetId).toBe("backendDistrict");
    const door = LOCATIONS_BY_ID.get("nodejs-building")!;
    expect(door).toMatchObject({ panel: "practice", practiceTrack: "BACKEND", districtId: "backend", buildingId: "nodejs-building" });
    expect(door.point[1]).toBeGreaterThan(tower.center[1] + tower.size[1] / 2);
    expect(areaPath(door.practiceTrack!)).toBe("/practice/backend");
  });

  it("makes the first tower west of the avenue the door to the Express.js practice, where it always stood", () => {
    const placed = BACKEND_BUILDINGS.filter((b) => b.buildingId === "expressjs-building");
    expect(placed).toHaveLength(1);
    expect(placed[0]).toMatchObject({ piece: "skyscraper-corner", x: -19, z: -58, height: 38 });
    const tower = getBuilding("expressjs-building");
    expect(tower.assetId).toBe("backendDistrict");
    const door = LOCATIONS_BY_ID.get("expressjs-building")!;
    expect(door).toMatchObject({ panel: "practice", practiceTrack: "EXPRESS", districtId: "backend", buildingId: "expressjs-building" });
    expect(door.point[1]).toBeGreaterThan(tower.center[1] + tower.size[1] / 2);
    expect(surfaceAt(...door.point)).toBe("walk");
    expect(areaPath(door.practiceTrack!)).toBe("/practice/express");
  });
});

import { describe, expect, it } from "vitest";
import { getBuilding } from "./buildings";
import { distanceToBuilding, showsDetail } from "./landmarks";
import { DISTRICTS } from "./districts";
import { WORLD_LOCATIONS } from "./locations";
import { BUILDINGS } from "./buildings";

const tower = getBuilding("developer-tower");

describe("landmark detail", () => {
  it("measures from the walls, not the centre", () => {
    expect(distanceToBuilding(tower, { x: 30, y: 5, z: 0 })).toBe(20);
    expect(distanceToBuilding(tower, { x: 3, y: 5, z: 3 })).toBe(0);
    expect(distanceToBuilding(tower, { x: 0, y: 73, z: 0 })).toBe(10);
  });

  it("holds on to the detailed model a little longer", () => {
    const camera = { x: 10 + 72, y: 5, z: 0 };
    expect(showsDetail(tower, camera, "medium", false)).toBe(false);
    expect(showsDetail(tower, camera, "medium", true)).toBe(true);
  });

  it("shows every building in detail to a player who arrives in its district or stands at its door", () => {
    for (const b of BUILDINGS) {
      const door = { x: b.center[0], y: 2, z: b.center[1] + b.size[1] / 2 + 6 };
      expect(showsDetail(b, door, "low", false), b.id).toBe(true);
    }
    for (const id of ["learning-academy", "coding-arena", "company-hq", "innovation-hub"]) {
      const b = getBuilding(id);
      const [x, z] = DISTRICTS[b.districtId].navigation.entryPoint;
      expect(showsDetail(b, { x, y: 3, z }, "low", false), id).toBe(true);
    }
  });

  it("shows the tower in detail at its own tour stop on High", () => {
    const [x, y, z] = WORLD_LOCATIONS.tower.camera.position;
    expect(showsDetail(tower, { x, y, z }, "high", false)).toBe(true);
  });
});

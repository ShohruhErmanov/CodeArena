import { describe, expect, it } from "vitest";
import { BUILDINGS, BUILDINGS_BY_ID } from "./buildings";
import { DISTRICT_ORDER, DISTRICTS, districtAt, isInsideBounds } from "./districts";
import { buildCollisionWorld, cityBlocksFor, PLACEHOLDER_EXCLUSIONS } from "./worldLayout";
import { LOCATIONS } from "@/features/locations/registry/locations";

describe("district registry", () => {
  it("defines the seven districts with complete metadata", () => {
    expect(DISTRICT_ORDER).toHaveLength(7);
    for (const id of DISTRICT_ORDER) {
      const d = DISTRICTS[id];
      expect(d.id).toBe(id);
      expect(d.name.length).toBeGreaterThan(3);
      expect(d.description.length).toBeGreaterThan(20);
      expect(d.navigation.streamRadius).toBeGreaterThan(0);
      if (d.status === "placeholder") expect(d.plannedPhase).toBeGreaterThanOrEqual(3);
    }
  });

  it("puts every district's entry point inside its own bounds or on an adjacent avenue", () => {
    for (const id of DISTRICT_ORDER) {
      const [x, z] = DISTRICTS[id].navigation.entryPoint;
      const inside = isInsideBounds(DISTRICTS[id].bounds, x, z);
      expect(inside || districtAt(x, z) === null).toBe(true);
    }
  });

  it("references only existing buildings that belong to the district", () => {
    for (const id of DISTRICT_ORDER) {
      for (const buildingId of DISTRICTS[id].buildingIds) {
        expect(BUILDINGS_BY_ID.get(buildingId)?.districtId).toBe(id);
      }
    }
  });

  it("has non-overlapping rectangular districts", () => {
    const rects = DISTRICT_ORDER.map((id) => DISTRICTS[id].bounds).filter((b) => b.kind === "rect");
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i]!;
        const b = rects[j]!;
        if (a.kind !== "rect" || b.kind !== "rect") continue;
        const overlap = a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
        expect(overlap).toBe(false);
      }
    }
  });

  it("resolves the district at a point", () => {
    expect(districtAt(0, 0)).toBe("central-plaza");
    expect(districtAt(60, -60)).toBe("tech");
    expect(districtAt(-60, 60)).toBe("competition");
    expect(districtAt(0, 100)).toBe("marketplace");
    expect(districtAt(0, -60)).toBe("backend"); // the northern boulevard
    expect(districtAt(0, -33)).toBeNull(); // between the ring and the Backend District
  });
});

describe("buildings and world layout", () => {
  it("places every building inside its district", () => {
    for (const b of BUILDINGS) {
      expect(isInsideBounds(DISTRICTS[b.districtId].bounds, b.center[0], b.center[1])).toBe(true);
    }
  });

  it("keeps placeholder blocks out of real buildings and the active Tech District", () => {
    for (const block of cityBlocksFor(96)) {
      for (const zone of PLACEHOLDER_EXCLUSIONS) {
        const overlaps =
          block.x + block.width / 2 > zone.minX &&
          block.x - block.width / 2 < zone.maxX &&
          block.z + block.depth / 2 > zone.minZ &&
          block.z - block.depth / 2 < zone.maxZ;
        expect(overlaps).toBe(false);
      }
    }
  });

  it("builds colliders for every building and block, with the plaza deck walkable", () => {
    const world = buildCollisionWorld(64);
    // FRONTEND colliders are checked in src/features/frontend-city/config/layout.test.ts, drivable cars in
    // src/features/vehicles/config/vehicles.test.ts, season trees in src/features/world/climate/seasonal/layout.test.ts, the scooter in src/features/scooter/scooter.test.ts.
    const named = world.colliders.filter(
      (c) => !c.id.startsWith("block-") && !c.id.startsWith("prop-") && !c.id.startsWith("frontend-") && !c.id.startsWith("backend-") && !c.id.startsWith("external-") && !c.id.startsWith("vehicle-") && !c.id.startsWith("season-tree-") && !c.id.startsWith("scooter-"),
    );
    expect(named.map((c) => c.id)).toEqual(BUILDINGS.map((b) => b.id));
    expect(world.colliders.filter((c) => c.id.startsWith("block-"))).toHaveLength(cityBlocksFor(64).length);
    expect(world.walkables[0]?.height).toBeCloseTo(0.3);
  });

  it("keeps every interaction point reachable: outside all colliders", () => {
    const world = buildCollisionWorld(96);
    for (const location of LOCATIONS) {
      const [x, z] = location.point;
      for (const c of world.colliders) {
        const inside =
          c.kind === "box"
            ? x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ
            : Math.hypot(x - c.x, z - c.z) < c.radius;
        expect(inside, `${location.id} point inside ${c.id}`).toBe(false);
      }
    }
  });
});

import { describe, expect, it } from "vitest";
import { LOCATIONS, LOCATIONS_BY_ID } from "../registry/locations";
import { findNearestInteractable } from "./proximity";

const tower = LOCATIONS_BY_ID.get("developer-tower")!;

describe("findNearestInteractable", () => {
  it("finds the Developer Tower when standing at its entrance", () => {
    expect(findNearestInteractable(LOCATIONS, tower.point[0], tower.point[1])?.id).toBe("developer-tower");
  });

  it("returns null away from every location", () => {
    expect(findNearestInteractable(LOCATIONS, 0, 60)).toBeNull();
  });

  it("applies hysteresis only to the current location", () => {
    const justOutside: [number, number] = [tower.point[0], tower.point[1] + tower.radius + 0.4];
    expect(findNearestInteractable(LOCATIONS, ...justOutside)).toBeNull();
    expect(findNearestInteractable(LOCATIONS, ...justOutside, "developer-tower")?.id).toBe("developer-tower");
  });

  it("picks the closer of two overlapping locations", () => {
    const a = { ...tower, id: "a", point: [0, 0] as const, radius: 10 };
    const b = { ...tower, id: "b", point: [4, 0] as const, radius: 10 };
    expect(findNearestInteractable([a, b], 3, 0)?.id).toBe("b");
  });
});

describe("location registry", () => {
  it("has unique ids and one location per interactive building", () => {
    const ids = LOCATIONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(LOCATIONS.map((l) => l.buildingId)).size).toBe(LOCATIONS.length);
  });

  it("marks placeholder-district locations as previews with a planned phase", () => {
    for (const location of LOCATIONS) {
      if (location.panel === "preview") expect(location.plannedPhase).toBeGreaterThanOrEqual(3);
      expect(location.features.length).toBeGreaterThan(0);
    }
  });

  it("includes the required example locations", () => {
    for (const id of ["developer-tower", "learning-academy", "coding-arena", "company-hq", "developer-marketplace"]) {
      expect(LOCATIONS_BY_ID.has(id)).toBe(true);
    }
  });
});

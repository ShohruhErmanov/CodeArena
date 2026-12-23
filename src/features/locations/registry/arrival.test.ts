import { describe, expect, it } from "vitest";
import { getBuilding } from "@/features/world/config/buildings";
import { DISTRICTS } from "@/features/world/config/districts";
import { arrivalOf, LOCATIONS } from "./locations";

describe("fast travel arrival", () => {
  it.each(LOCATIONS.map((l) => [l.id, l] as const))("puts the player at the door of %s, looking at the building", (_, location) => {
    const { point, yaw } = arrivalOf({ districtId: location.districtId, locationId: location.id });
    expect(point).toEqual(location.point);
    const [x, z] = getBuilding(location.buildingId).center;
    const distance = Math.hypot(x - point[0], z - point[1]);
    expect((Math.sin(yaw) * (x - point[0]) + Math.cos(yaw) * (z - point[1])) / distance).toBeCloseTo(1);
  });

  it("uses the district's entry point without a location", () => {
    const { entryPoint, entryYaw } = DISTRICTS.tech.navigation;
    expect(arrivalOf({ districtId: "tech" })).toEqual({ point: entryPoint, yaw: entryYaw });
  });
});

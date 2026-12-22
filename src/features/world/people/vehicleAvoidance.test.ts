import { describe, expect, it } from "vitest";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { avoid, type Obstacle } from "./avoidance";
import { getWalkMap } from "./walkMap";

const map = getWalkMap();

describe("pedestrians and the drivable cars", () => {
  it("leaves the cars out of the walk map: they move, and are avoided where they are", () => {
    // A parked car's spot is road like any other once the car has driven off.
    for (const car of getVehicleRuntimes()) {
      expect(map.isRoad(car.state.x, car.state.z), car.id).toBe(true);
      expect(map.keepOutOfSolids(car.state.x, car.state.z).collided, car.id).toBe(false);
    }
  });

  it("steps aside from a car coming along the pavement", () => {
    // On the wide pavement beside the southern avenue, walking south; a car comes the other way.
    const self = { x: 6.4, z: 58, vx: 0, vz: 1.3 };
    const wanted = { vx: 0, vz: 1.3 };
    const car: Obstacle = { x: 6.4, z: 63, vx: 0, vz: -4, radius: 0.9 };
    avoid(self, wanted, [car], map);
    expect(Math.abs(wanted.vx)).toBeGreaterThan(0.2);
  });
});

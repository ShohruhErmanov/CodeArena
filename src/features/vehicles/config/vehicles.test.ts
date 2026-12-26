import { describe, expect, it } from "vitest";
import { drawablePlacements, EXTERNAL_PLACEMENTS, externalColliders } from "@/features/world/config/externalPlacements";
import { surfaceAt } from "@/features/world/config/streets";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { resolveCircle, terrainAt } from "@/features/character/physics/collision";
import { SPAWN } from "@/features/character/runtime";
import { footprint, worldFor } from "../physics/vehiclePhysics";
import { colliderPrefix, getVehicleRuntimes } from "../runtime";
import { doorClear } from "../systems/vehicleLoop";
import { isDrivableAsset, VEHICLES } from "./vehicles";

describe("drivable cars", () => {
  it("builds all eleven cars from their measured rigs", () => {
    expect(VEHICLES.map((v) => v.code).sort()).toEqual(["captiva", "cobalt", "damas", "equinox", "gentra", "malibu", "monza", "onix", "tahoe", "tracker", "traverse"]);
    for (const v of VEHICLES) {
      // Real-world proportions: from the Damas (1.84 m wheelbase) to the Traverse (3.07 m).
      const real = { gentra: 2.6, malibu: 2.83, tahoe: 2.95, traverse: 3.07, equinox: 2.73, onix: 2.6, cobalt: 2.62, damas: 1.84, captiva: 2.75, tracker: 2.57, monza: 2.64 }[v.code];
      expect(Math.abs(v.wheelbase - real), v.code).toBeLessThan(0.1);
      expect(v.wheelRadius, v.code).toBeGreaterThan(0.27);
      expect(v.wheelRadius, v.code).toBeLessThan(0.42);
      // The driver sits inside the car on its left (+X), behind the steering wheel.
      expect(v.hip[0], v.code).toBeGreaterThan(0.2);
      expect(v.hip[0], v.code).toBeLessThan(v.width / 2);
      expect(v.hip[2], v.code).toBeLessThan(v.steering.pivot[2]);
      // The spot to get in is outside the body, on the driver's side.
      expect(v.doorside[0], v.code).toBeGreaterThan(v.width / 2);
      expect(Math.abs(v.doorside[2]), v.code).toBeLessThan(v.length / 2);
      // Doors swing outward.
      expect(v.door.openAngle, v.code).toBeLessThan(0);
      // The head stays under the roof, the legs reach the pedals, the arms the steering wheel.
      expect(v.hip[1] + 0.84, v.code).toBeLessThan(v.height);
      expect(Math.hypot(v.pedals.left[1] - v.hip[1], v.pedals.left[2] - v.hip[2]), v.code).toBeLessThan(0.9);
      expect(v.pedals.left[1], v.code).toBeLessThan(v.hip[1]);
      expect(v.steering.pivot[1] - v.hip[1], v.code).toBeGreaterThan(0.2);
      // Lamps sit at the ends of the car, inside its footprint.
      for (const [x, , z] of v.lamps.head) expect(Math.abs(x) < v.width / 2 && z > v.length / 2 - 0.6 && z < v.length / 2 + 0.1, v.code).toBe(true);
      for (const [x, , z] of v.lamps.tail) expect(Math.abs(x) < v.width / 2 && z < -v.length / 2 + 0.6 && z > -v.length / 2 - 0.1, v.code).toBe(true);
      expect(v.lamps.left.every(([x]) => x > 0) && v.lamps.right.every(([x]) => x < 0), v.code).toBe(true);
    }
  });

  it("offers a cockpit only where the model has a cabin, and a profile of its own per car", () => {
    const [gentra, malibu] = ["gentra", "malibu"].map((c) => VEHICLES.find((v) => v.code === c)!);
    expect(gentra!.cockpit).toBe(false);
    expect(gentra!.steering.node).toBeNull();
    expect(malibu!.cockpit).toBe(true);
    expect(malibu!.steering.node).toBe("Steering_Wheel");
    expect(new Set(VEHICLES.map((v) => v.profile)).size).toBe(VEHICLES.length);
  });

  it("takes the cars out of the static placements and collides them where they are", () => {
    expect(drawablePlacements().some((p) => isDrivableAsset(p.asset))).toBe(false);
    expect(externalColliders().some((c) => /chevrolet/.test(c.id))).toBe(false);
    const cars = getVehicleRuntimes();
    expect(cars).toHaveLength(11);
    for (const car of cars) {
      const placement = EXTERNAL_PLACEMENTS.find((p) => p.asset === car.spec.assetId)!;
      expect([car.state.x, car.state.z, car.state.yaw]).toEqual([placement.x, placement.z, placement.yaw]);
    }
    const ids = buildCollisionWorld(0).colliders.map((c) => c.id);
    expect(ids.filter((id) => id.startsWith("vehicle-gentra-"))).toHaveLength(4);
    expect(ids.filter((id) => id.startsWith("vehicle-malibu-"))).toHaveLength(4);
  });

  it("parks every car on a road, touching nothing, with room to open the driver's door", () => {
    const world = buildCollisionWorld(Infinity);
    for (const car of getVehicleRuntimes()) {
      const { x, z, yaw } = car.state;
      const others = worldFor(world, colliderPrefix(car.id));
      const { radius, offsets } = footprint(car.spec);
      for (const o of offsets) {
        const [cx, cz] = [x + Math.sin(yaw) * o, z + Math.cos(yaw) * o];
        expect(resolveCircle(others, cx, cz, radius, terrainAt(world, cx, cz), 0.35).collided, car.id).toBe(false);
        expect(surfaceAt(cx, cz), car.id).toBe("road");
      }
      expect(doorClear(car, world), car.id).toBe(true);
      expect(Math.hypot(x - SPAWN.x, z - SPAWN.z), car.id).toBeGreaterThan(15);
    }
  });
});

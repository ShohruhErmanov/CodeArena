import { describe, expect, it } from "vitest";
import { drawablePlacements, EXTERNAL_PLACEMENTS, externalColliders } from "@/features/world/config/externalPlacements";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { getVehicleRuntimes } from "../runtime";
import { isDrivableAsset, VEHICLES } from "./vehicles";

describe("drivable cars", () => {
  it("builds both cars from their measured rigs", () => {
    expect(VEHICLES.map((v) => v.code).sort()).toEqual(["gentra", "malibu"]);
    for (const v of VEHICLES) {
      // Real-world proportions: Gentra 2.60 m wheelbase, Malibu 2.83 m.
      expect(v.wheelbase, v.code).toBeGreaterThan(2.5);
      expect(v.wheelbase, v.code).toBeLessThan(2.95);
      expect(v.wheelRadius, v.code).toBeGreaterThan(0.28);
      expect(v.wheelRadius, v.code).toBeLessThan(0.38);
      // The driver sits inside the car on its left (+X), behind the steering wheel.
      expect(v.hip[0], v.code).toBeGreaterThan(0.2);
      expect(v.hip[0], v.code).toBeLessThan(v.width / 2);
      expect(v.hip[2], v.code).toBeLessThan(v.steering.pivot[2]);
      // The spot to get in is outside the body, on the driver's side.
      expect(v.doorside[0], v.code).toBeGreaterThan(v.width / 2);
      expect(Math.abs(v.doorside[2]), v.code).toBeLessThan(v.length / 2);
      // Doors swing outward.
      expect(v.door.openAngle, v.code).toBeLessThan(0);
    }
  });

  it("offers a cockpit only where the model has a cabin, and separate tuning per car", () => {
    const [gentra, malibu] = ["gentra", "malibu"].map((c) => VEHICLES.find((v) => v.code === c)!);
    expect(gentra!.cockpit).toBe(false);
    expect(gentra!.steering.node).toBeNull();
    expect(malibu!.cockpit).toBe(true);
    expect(malibu!.steering.node).toBe("Steering_Wheel");
    expect(gentra!.tuning).not.toBe(malibu!.tuning);
  });

  it("takes the cars out of the static placements and collides them where they are", () => {
    expect(drawablePlacements().some((p) => isDrivableAsset(p.asset))).toBe(false);
    expect(externalColliders().some((c) => c.id.includes("chevrolet"))).toBe(false);
    const cars = getVehicleRuntimes();
    expect(cars).toHaveLength(2);
    for (const car of cars) {
      const placement = EXTERNAL_PLACEMENTS.find((p) => p.asset === car.spec.assetId)!;
      expect([car.state.x, car.state.z, car.state.yaw]).toEqual([placement.x, placement.z, placement.yaw]);
    }
    const ids = buildCollisionWorld(0).colliders.map((c) => c.id);
    expect(ids.filter((id) => id.startsWith("vehicle-gentra-"))).toHaveLength(4);
    expect(ids.filter((id) => id.startsWith("vehicle-malibu-"))).toHaveLength(4);
  });
});

import { describe, expect, it } from "vitest";
import { getVehicleRuntimes } from "@/features/vehicles/runtime";
import { createVehicleState, stepVehicle, type VehicleInput } from "@/features/vehicles/physics/vehiclePhysics";
import { brakingLimit } from "@/features/vehicles/physics/limits";
import { CURVES, type Surface } from "@/features/vehicles/physics/tyre";
import { roadOf } from "@/features/vehicles/validation/trials";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { roadNetwork } from "../network/network";
import { SignalSystem } from "../signals/signals";
import { RedLightGuard } from "./redLight";

const net = roadNetwork();
const empty: CollisionWorld = { colliders: [], walkables: [], bounds: { minX: -1e4, maxX: 1e4, minZ: -1e4, maxZ: 1e4 } };

/** Drives the player's car at an arm with the pedals given, and says where its bumper is from the line. */
function drive(armId: string, from: number, seconds: number, pedals: (t: number) => Partial<VehicleInput>, side = 0, prepare: (s: SignalSystem) => void = () => {}, surface: Surface = "dry") {
  const signals = new SignalSystem(net);
  const guard = new RedLightGuard(net, signals);
  prepare(signals);
  const { spec } = getVehicleRuntimes()[0]!;
  const arm = [...net.junctions.values()].flatMap((j) => j.arms).find((a) => a.id === armId)!;
  const [ox, oz] = [Math.sin(arm.pose.yaw), Math.cos(arm.pose.yaw)];
  const away = from + spec.length / 2;
  const car = createVehicleState(arm.pose.x + ox * away - oz * side, arm.pose.z + oz * away + ox * side, arm.pose.yaw + Math.PI);
  const seen: { t: number; distance: number; speed: number; light: string | undefined; holds: boolean }[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    signals.step(1 / 60, () => false);
    const input: VehicleInput = { throttle: 0, steer: 0, handbrake: false, ...pedals(t) };
    guard.apply(car, spec.length, input, { demand: spec.profile.brakes.demand, limit: brakingLimit(spec.profile, CURVES[surface].d) });
    stepVehicle(car, input, spec, 1 / 60, empty, () => 0, roadOf(surface));
    seen.push({ t, distance: (car.x - arm.pose.x) * ox + (car.z - arm.pose.z) * oz - spec.length / 2, speed: car.speed, light: guard.ahead?.arm === armId ? guard.ahead.light : undefined, holds: guard.ahead?.holds ?? false });
  }
  return seen;
}
const ARM = "market-street+south-avenue/n";
/** Until the light has just turned to something. */
const until = (light: string) => (s: SignalSystem) => {
  for (let i = 0; i < 4000 && s.lightAt(ARM) === light; i += 1) s.step(1 / 30, () => false);
  for (let i = 0; i < 4000 && s.lightAt(ARM) !== light; i += 1) s.step(1 / 30, () => false);
};

describe("red lights for the player's car", () => {
  it.each([25, 60, 85])("stop it before the line at full throttle from %d metres", (from) => {
    const seen = drive(ARM, from, 40, () => ({ throttle: 1 }), 0, until("RED"));
    const red = seen.filter((s) => s.light === "RED" || s.light === "RED_AND_YELLOW");
    expect(Math.min(...red.map((s) => s.distance))).toBeGreaterThan(0.2);
    expect(red.some((s) => s.holds && s.speed < 0.1 && s.distance < 2.5)).toBe(true);
    // ... and at green it drives on.
    expect(seen.at(-1)!.distance).toBeLessThan(-10);
  });

  it.each(["wet", "snow"] as const)("stop it before the line on a %s road too", (surface) => {
    const seen = drive(ARM, 80, 40, () => ({ throttle: 1 }), 0, until("RED"), surface);
    const red = seen.filter((s) => s.light === "RED" || s.light === "RED_AND_YELLOW");
    expect(red.some((s) => s.holds)).toBe(true);
    expect(Math.min(...red.map((s) => s.distance))).toBeGreaterThan(0);
  });

  it("cannot be passed on the wrong side of the road", () => {
    const seen = drive(ARM, 40, 14, () => ({ throttle: 1 }), 3, until("RED"));
    expect(Math.min(...seen.map((s) => s.distance))).toBeGreaterThan(0.2);
  });

  it("leave reversing and driving away to the player", () => {
    const seen = drive(ARM, 1, 5, () => ({ throttle: -1 }), 0, until("RED"));
    expect(seen.at(-1)!.distance).toBeGreaterThan(4);
  });

  it("do nothing at green", () => {
    const seen = drive(ARM, 40, 8, () => ({ throttle: 1 }), 0, until("GREEN"));
    expect(seen.every((s) => !s.holds)).toBe(true);
    expect(seen.at(-1)!.distance).toBeLessThan(0);
  });
});

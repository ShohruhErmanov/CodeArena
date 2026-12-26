import { describe, expect, it } from "vitest";
import { ownedCarSpec } from "../config/ownedCars";
import { VEHICLES } from "../config/vehicles";
import { createEngine, stepEngine } from "../physics/engine";
import { createVehicleState, type VehicleInput, type VehicleState } from "../physics/vehiclePhysics";
import { createLights } from "../state/lights";
import { roadOf, rolling, step, type TrialOptions } from "../validation/trials";
import { harmonics } from "./carSound";
import { createMix, mixOf } from "./mix";

const spec = VEHICLES.find((v) => v.code === "gentra")!;
const NO_AIDS = { abs: false, tcs: false, esc: false };

/** Drives and gives the mix of every step. */
function listen(state: VehicleState, input: Partial<VehicleInput>, seconds: number, on: TrialOptions = {}) {
  const engine = createEngine();
  engine.running = true;
  return Array.from({ length: Math.round(seconds * 60) }, () => {
    step(state, spec, input, on);
    stepEngine(engine, state.chassis.drive, spec.profile.engine.idle, 1 / 60);
    return { ...mixOf({ engine, state, lights: createLights(), horn: false, spec }, createMix()), rpm: engine.rpm, gear: state.chassis.drive.gear };
  });
}

describe("sound of a car", () => {
  it("has the pitch of the engine speed, falls with every change up, and never jumps between two steps", () => {
    const heard = listen(createVehicleState(0, 0, 0), { throttle: 1 }, 20).slice(30);
    for (const m of heard) expect(m.cycleHz).toBeCloseTo(m.rpm / 120, 6);
    const changes = heard.flatMap((m, i) => (i > 0 && m.gear > heard[i - 1]!.gear ? [i] : []));
    expect(changes.length).toBeGreaterThan(1);
    for (const at of changes) expect(heard[Math.min(heard.length - 1, at + 45)]!.cycleHz).toBeLessThan(heard[at - 1]!.cycleHz);
    heard.slice(1).forEach((m, i) => {
      for (const key of ["engine", "low", "mid", "high", "road"] as const) expect(Math.abs(m[key] - heard[i]![key]), key).toBeLessThan(0.2);
    });
  });

  it("hands over from low to high characters at equal power", () => {
    for (const m of listen(createVehicleState(0, 0, 0), { throttle: 1 }, 12)) expect(m.low ** 2 + m.mid ** 2 + m.high ** 2).toBeCloseTo(1, 6);
  });

  it("is louder under load than when it rolls at the same speed", () => {
    const pull = listen(rolling(spec, 20), { throttle: 1 }, 0.8).at(-1)!;
    const roll = listen(rolling(spec, 20), {}, 0.8).at(-1)!;
    expect(pull.engine).toBeGreaterThan(roll.engine + 0.2);
    expect(pull.breath).toBeGreaterThan(roll.breath);
  });

  it("does not squeal in ordinary driving, but does when the tyres slide on a dry road", () => {
    const calm = [...listen(rolling(spec, 14), { throttle: 0.2, steer: 0.2 }, 2), ...listen(rolling(spec, 14), { throttle: -0.4 }, 2)];
    expect(Math.max(...calm.map((m) => m.squeal))).toBe(0);
    expect(Math.max(...listen(rolling(spec, 20), { throttle: -1 }, 1, { aids: NO_AIDS }).map((m) => m.squeal))).toBeGreaterThan(0.7);
    expect(Math.max(...listen(rolling(spec, 20), { throttle: -1 }, 1, { aids: NO_AIDS, road: roadOf("snow") }).map((m) => m.squeal))).toBe(0);
  });

  it("hears the road: water hisses, stones crunch, snow is soft", () => {
    const on = (surface: Parameters<typeof roadOf>[0], water = 0) => listen(rolling(spec, 16), { throttle: 0.2 }, 0.5, { road: roadOf(surface, water) }).at(-1)!;
    expect(on("dry").hiss + on("dry").crunch).toBe(0);
    expect(on("wet", 1.5).hiss).toBeGreaterThan(0.6);
    expect(on("gravel").crunch).toBeGreaterThan(0.6);
    expect(on("snow").crunch).toBeGreaterThan(0.2);
    expect(on("snow").road).toBeLessThan(on("dry").road * 0.6);
  });

  it("chatters while the anti-lock brakes work, and only then", () => {
    expect(listen(rolling(spec, 20), { throttle: -1 }, 1).some((m) => m.abs)).toBe(true);
    expect(listen(rolling(spec, 20), { throttle: -1 }, 1, { aids: NO_AIDS }).some((m) => m.abs)).toBe(false);
  });

  it("gives every engine the overtones of its cylinders", () => {
    for (const { profile } of [...VEHICLES, ownedCarSpec("mercedes-amg-gt", "gt")]) {
      const parts = harmonics(profile.engine.cylinders, "mid");
      const strongest = parts.indexOf(Math.max(...parts));
      expect([profile.engine.cylinders, profile.engine.cylinders / 2]).toContain(strongest);
    }
    expect(harmonics(4, "high")[16]! / harmonics(4, "high")[4]!).toBeGreaterThan(harmonics(4, "low")[16]! / harmonics(4, "low")[4]!);
  });
});

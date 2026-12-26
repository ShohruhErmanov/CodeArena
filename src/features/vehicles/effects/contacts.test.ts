import { beforeEach, describe, expect, it } from "vitest";
import { VEHICLES } from "../config/vehicles";
import { ownedCarSpec } from "../config/ownedCars";
import { createVehicleState, type StepSpec, type VehicleInput, type VehicleState } from "../physics/vehiclePhysics";
import { roadOf, rolling, step, type TrialOptions } from "../validation/trials";
import { clearEffects, marks, MOST_MARKS, MOST_PUFFS, puffs, recordContacts, setEffectCapacity, TRACES } from "./contacts";

const gentra = VEHICLES.find((v) => v.code === "gentra")!;
const m3 = ownedCarSpec("bmw-m3-e36", "m3");
const NO_AIDS = { abs: false, tcs: false, esc: false };
const flat = () => 0;
const drive = (s: VehicleState, spec: StepSpec, seconds: number, input: Partial<VehicleInput>, on: TrialOptions = {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(s, spec, input, on);
    recordContacts(s, spec, 1 / 60, flat);
  }
  return s;
};
const traces = () => new Set(Array.from({ length: Math.min(marks.written, marks.capacity) }, (_, i) => TRACES[marks.detail[i * 12 + 1]!]!));

beforeEach(() => {
  setEffectCapacity(MOST_MARKS, MOST_PUFFS);
  clearEffects();
});

describe("tyre marks", () => {
  it("leaves none in ordinary driving on a dry road: pulling away, a bend, a stop", () => {
    const s = createVehicleState(0, 0, 0);
    drive(s, gentra, 5, { throttle: 0.6 });
    drive(s, gentra, 2, { throttle: 0.2, steer: 0.25 });
    drive(s, gentra, 4, { throttle: -0.4 });
    expect(marks.written).toBe(0);
    expect(puffs.written).toBe(0);
  });

  it("draws four stripes of rubber when the wheels lock, none when anti-lock brakes work", () => {
    drive(rolling(gentra, 20), gentra, 3, { throttle: -1 }, { aids: NO_AIDS });
    expect(traces()).toEqual(new Set(["rubber"]));
    const locked = marks.written;
    expect(locked).toBeGreaterThan(200);
    clearEffects();
    drive(rolling(gentra, 20), gentra, 3, { throttle: -1 });
    expect(marks.written).toBeLessThan(locked * 0.35);
  });

  it("draws them only where a driven wheel spins, as wide as the tyre and under it", () => {
    const s = createVehicleState(0, 0, 0);
    drive(s, m3, 1.5, { throttle: 1 }, { aids: NO_AIDS });
    expect(marks.written).toBeGreaterThan(4);
    for (let i = 0; i < marks.written; i += 1) {
      const [lx, , lz, rx, , rz] = marks.position.subarray(i * 12, i * 12 + 6);
      expect(Math.hypot(lx! - rx!, lz! - rz!)).toBeCloseTo(m3.profile.tyre.width, 2);
      expect(Math.abs(Math.abs((lx! + rx!) / 2) - Math.abs(m3.wheels.rl.pivot[0]))).toBeLessThan(0.05);
    }
  });

  it("prints a track into snow at any speed, and joins its pieces without gaps", () => {
    drive(rolling(gentra, 8), gentra, 2, { throttle: 0.2, steer: 0.4 }, { road: roadOf("snow") });
    expect(traces()).toEqual(new Set(["snow"]));
    // The end of one piece is the start of the next one of the same wheel.
    const starts = new Set<string>();
    const key = (at: number) => Array.from(marks.position.subarray(at, at + 3), (v) => v.toFixed(3)).join();
    for (let i = 0; i < marks.written; i += 1) starts.add(key(i * 12));
    let joined = 0;
    for (let i = 0; i < marks.written; i += 1) if (starts.has(key(i * 12 + 6))) joined += 1;
    expect(joined).toBe(marks.written - 4);
  });

  it("follows the ground and never leaves its fixed space", () => {
    setEffectCapacity(64, 20);
    const s = rolling(gentra, 15);
    for (let i = 0; i < 60 * 20; i += 1) {
      step(s, gentra, { throttle: 0.3 }, { road: roadOf("snow") });
      recordContacts(s, gentra, 1 / 60, (_x, z) => z * 0.1);
    }
    expect(marks.written).toBeGreaterThan(64);
    for (let i = 0; i < 64; i += 1) expect(marks.position[i * 12 + 1]! - marks.position[i * 12 + 2]! * 0.1).toBeCloseTo(0.012, 3);
    expect(marks.detail.subarray(64 * 12).every((v) => v === 0)).toBe(true);
  });

  it("does not draw a line across the city when the car is put back somewhere else", () => {
    const s = rolling(gentra, 10);
    drive(s, gentra, 1, {}, { road: roadOf("snow") });
    s.x += 60;
    drive(s, gentra, 1, {}, { road: roadOf("snow") });
    for (let i = 0; i < marks.written; i += 1) {
      const p = marks.position.subarray(i * 12, i * 12 + 12);
      expect(Math.hypot(p[0]! - p[6]!, p[2]! - p[8]!)).toBeLessThan(1);
    }
  });

  it("throws up smoke, spray, powder or dust where there is a reason", () => {
    const kinds = () => new Set(Array.from({ length: Math.min(puffs.written, puffs.capacity) }, (_, i) => puffs.detail[i * 3]));
    drive(rolling(gentra, 20), gentra, 1.5, { throttle: -1 }, { aids: NO_AIDS });
    expect(kinds()).toEqual(new Set([0]));
    for (const [road, kind] of [[roadOf("wet", 2), 1], [roadOf("snow"), 2], [roadOf("gravel"), 3]] as const) {
      clearEffects();
      drive(rolling(gentra, 20), gentra, 1, { throttle: 0.3 }, { road });
      expect(kinds()).toEqual(new Set([kind]));
    }
  });
});

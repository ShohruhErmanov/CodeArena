import { describe, expect, it } from "vitest";
import { createLights } from "../state/lights";
import { createMix, mixOf } from "../audio/mix";
import { VEHICLES } from "../config/vehicles";
import { createEngine, stepEngine } from "./engine";
import { createVehicleState } from "./vehiclePhysics";

const run = (tuning: (typeof VEHICLES)[number]["tuning"], speed: number, throttle: number, seconds = 3) => {
  const engine = createEngine();
  engine.running = true;
  for (let t = 0; t < seconds; t += 1 / 60) stepEngine(engine, speed, throttle, tuning, 1 / 60);
  return engine;
};

describe("engine and gearbox", () => {
  for (const { code, tuning, ...rest } of VEHICLES) {
    it(`${code}: idles at rest, uses every gear, never leaves its rev range`, () => {
      expect(run(tuning, 0, 0).rpm).toBeCloseTo(tuning.gearbox.idle, -1);
      const engine = createEngine();
      engine.running = true;
      const gears = new Set<number>();
      for (let v = 0; v <= tuning.maxSpeed; v += tuning.maxSpeed / 1200) {
        stepEngine(engine, v, 1, tuning, 1 / 60);
        gears.add(engine.gear);
        expect(engine.rpm).toBeLessThanOrEqual(tuning.gearbox.shift + 1);
      }
      expect(gears.size).toBe(tuning.gearbox.gears);
      // Slowing down again ends in first gear.
      for (let v = tuning.maxSpeed; v >= 0; v -= tuning.maxSpeed / 600) stepEngine(engine, v, 0, tuning, 1 / 60);
      expect(engine.gear).toBe(1);

      const state = { ...createVehicleState(0, 0, 0), speed: 0 };
      const mix = mixOf({ engine: run(tuning, 0, 0), state, lights: createLights(), horn: false, spec: { code, tuning, ...rest } }, false, createMix());
      expect(mix.engine).toBeGreaterThan(0.2);
      expect(mix.road + mix.squeal).toBe(0);
    });
  }

  it("holds its gear around a shift point instead of hunting", () => {
    const { tuning } = VEHICLES[0]!;
    const engine = createEngine();
    engine.running = true;
    let changes = 0;
    let last = 1;
    for (let i = 0; i < 600; i += 1) {
      stepEngine(engine, tuning.maxSpeed * 0.3 + Math.sin(i / 10) * 0.4, 0.5, tuning, 1 / 60);
      if (i > 60 && engine.gear !== last) changes += 1;
      last = engine.gear;
    }
    expect(changes).toBeLessThanOrEqual(1);
  });

  it("falls silent when switched off", () => {
    const { tuning } = VEHICLES[0]!;
    const engine = run(tuning, 0, 0);
    engine.running = false;
    for (let t = 0; t < 3; t += 1 / 60) stepEngine(engine, 0, 0, tuning, 1 / 60);
    expect(engine.rpm).toBe(0);
  });
});

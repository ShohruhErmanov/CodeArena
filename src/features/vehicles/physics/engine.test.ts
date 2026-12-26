import { describe, expect, it } from "vitest";
import { createLights } from "../state/lights";
import { createMix, mixOf } from "../audio/mix";
import { VEHICLES } from "../config/vehicles";
import { accelerate, rolling, step } from "../validation/trials";
import { createEngine, stepEngine } from "./engine";
import { fullTorque } from "./powertrain";
import { createVehicleState } from "./vehiclePhysics";

describe("engine and gearbox", () => {
  for (const spec of VEHICLES) {
    const { engine: e, gearbox, limiter } = spec.profile;
    it(`${spec.code}: reaches the published power and torque, and no more`, () => {
      let [power, torque] = [0, 0];
      for (let rpm = e.idle; rpm <= e.redline; rpm += 25) {
        torque = Math.max(torque, fullTorque(e, rpm));
        power = Math.max(power, (fullTorque(e, rpm) * rpm * 2 * Math.PI) / 60);
      }
      expect(torque).toBeCloseTo(e.torque, 0);
      expect(power / e.power).toBeGreaterThan(0.98);
      expect(power / e.power).toBeLessThan(1.03);
    });

    it(`${spec.code}: changes up one gear after the other and never over-revs`, () => {
      const s = createVehicleState(0, 0, 0);
      const gears: number[] = [];
      for (let t = 0; t < 60; t += 1 / 60) {
        step(s, spec, { throttle: 1 });
        const { gear, rpm } = s.chassis.drive;
        if (gears.at(-1) !== gear) gears.push(gear);
        expect(rpm).toBeLessThanOrEqual(e.redline * 1.03);
      }
      expect(gears).toEqual(gears.map((_, i) => i + 1));
      if (gearbox.kind !== "cvt") expect(gears.length).toBeGreaterThan(3);
      if (limiter) expect(s.speed).toBeLessThan(limiter + 0.5);
      // Slowing down again ends in first gear, at idle.
      while (s.speed > 0.31) step(s, spec, { throttle: -1 });
      for (let i = 0; i < 90; i += 1) step(s, spec, {});
      expect(s.chassis.drive.gear).toBe(1);
      expect(s.chassis.drive.rpm).toBeCloseTo(e.idle, -1);
    });
  }

  it("turns engine and wheels together through the gear", () => {
    const spec = VEHICLES.find((v) => v.code === "gentra")!;
    const s = createVehicleState(0, 0, 0);
    for (let i = 0; i < 60 * 9; i += 1) step(s, spec, { throttle: 1 });
    const { gear, rpm, locked } = s.chassis.drive;
    const { ratios, final } = spec.profile.gearbox;
    expect(locked).toBe(true);
    expect(rpm).toBeCloseTo((s.chassis.wheels[0].omega * ratios[gear - 1]! * final * 60) / (2 * Math.PI), -2);
  });

  it("holds its gear at a steady speed instead of hunting", () => {
    const spec = VEHICLES.find((v) => v.code === "gentra")!;
    for (const kmh of [30, 45, 60, 80, 110]) {
      const s = rolling(spec, kmh / 3.6);
      let [changes, last] = [0, 0];
      for (let i = 0; i < 60 * 20; i += 1) {
        // A driver who keeps the speed with small movements of the foot.
        step(s, spec, { throttle: Math.max(0, Math.min(1, (kmh / 3.6 - s.speed) * 0.8 + 0.15)) });
        if (i > 180 && s.chassis.drive.gear !== last) changes += 1;
        last = s.chassis.drive.gear;
      }
      expect(changes, `${kmh} km/h`).toBeLessThanOrEqual(1);
    }
  });

  it("brakes the car a little when the throttle is closed", () => {
    const spec = VEHICLES.find((v) => v.code === "gentra")!;
    const s = rolling(spec, 20);
    for (let i = 0; i < 180; i += 1) step(s, spec, {});
    expect(20 - s.speed).toBeGreaterThan(0.5);
    expect(20 - s.speed).toBeLessThan(4);
  });

  it("is heard at idle and falls silent when switched off", () => {
    const spec = VEHICLES[0]!;
    const state = createVehicleState(0, 0, 0);
    const { idle } = spec.profile.engine;
    const engine = createEngine();
    engine.running = true;
    for (let t = 0; t < 2; t += 1 / 60) {
      step(state, spec, {});
      stepEngine(engine, state.chassis.drive, idle, 1 / 60);
    }
    expect(engine.rpm).toBeCloseTo(idle, -1);
    const mix = mixOf({ engine, state, lights: createLights(), horn: false, spec }, createMix());
    expect(mix.engine).toBeGreaterThan(0.2);
    expect(mix.road + mix.squeal).toBe(0);
    engine.running = false;
    for (let t = 0; t < 3; t += 1 / 60) stepEngine(engine, state.chassis.drive, idle, 1 / 60);
    expect(engine.rpm).toBe(0);
  });

  it("is quicker with a stronger engine", () => {
    const time = (code: string) => accelerate(VEHICLES.find((v) => v.code === code)!).to100;
    expect(time("malibu")).toBeLessThan(time("gentra"));
    expect(time("gentra")).toBeLessThan(time("damas"));
  });
});

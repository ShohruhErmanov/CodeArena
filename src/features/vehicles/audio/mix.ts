import type { VehicleRuntime } from "../runtime";
import { flashing } from "../state/lights";

/** What the car sounds like at one moment: loudness 0…1 and pitch of each voice. Pure, so it can be tested without sound. */
export interface CarMix {
  /** Firing frequency (Hz) and loudness of the engine, and how open its sound is (low-pass, Hz). */
  engineHz: number;
  engine: number;
  brightness: number;
  /** Tyres and wind. */
  road: number;
  squeal: number;
  horn: boolean;
  tick: boolean;
}

export const createMix = (): CarMix => ({ engineHz: 20, engine: 0, brightness: 200, road: 0, squeal: 0, horn: false, tick: false });

export function mixOf(car: Pick<VehicleRuntime, "engine" | "state" | "lights" | "horn" | "spec">, handbrake: boolean, out: CarMix): CarMix {
  const { engine, state, spec } = car;
  const speed = Math.abs(state.speed);
  // A four-stroke engine fires each cylinder every second turn.
  out.engineHz = Math.max(12, (engine.rpm / 60) * (spec.tuning.cylinders / 2));
  const awake = Math.min(1, engine.rpm / spec.tuning.gearbox.idle);
  out.engine = awake * (0.3 + 0.55 * engine.load + 0.15 * Math.min(1, engine.rpm / spec.tuning.gearbox.shift));
  out.brightness = 170 + engine.rpm * 0.09 + engine.load * 650;
  out.road = Math.min(1, (speed / 30) ** 1.5);
  const sliding = Math.max(0, Math.abs(state.latAccel) / spec.tuning.grip - 0.82) * 3;
  out.squeal = speed < 4 ? 0 : Math.min(1, sliding + (handbrake ? 0.8 : 0));
  out.horn = car.horn;
  out.tick = flashing(car.lights);
  return out;
}

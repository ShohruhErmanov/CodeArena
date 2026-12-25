import type { VehicleTuning } from "../config/tuning";

/**
 * The engine as it is heard and shown: revolutions and the gear of an automatic gearbox, worked out from the car's speed.
 * It does not push the car (see driveAcceleration); it makes the sound and the dashboard believable.
 */
export interface EngineState {
  running: boolean;
  rpm: number;
  /** Forward gear, from 1. */
  gear: number;
  /** Throttle as the engine feels it, smoothed. */
  load: number;
}

export const createEngine = (): EngineState => ({ running: false, rpm: 0, gear: 1, load: 0 });

/** Speed (share of the top speed) at which a gear is changed up: gears lie closer together at the bottom. */
export function shiftPoint(gear: number, gears: number): number {
  return gear >= gears ? 1 : (gear / gears) ** 1.35;
}

export function stepEngine(engine: EngineState, speed: number, throttle: number, tuning: Pick<VehicleTuning, "maxSpeed" | "maxReverse" | "gearbox">, dt: number): void {
  const { gears, idle, shift } = tuning.gearbox;
  const ease = (rate: number) => 1 - Math.exp(-dt * rate);
  if (!engine.running) {
    engine.load += -engine.load * ease(6);
    engine.rpm += -engine.rpm * ease(5);
    if (engine.rpm < 1) engine.rpm = 0;
    engine.gear = 1;
    return;
  }
  const pull = speed < -0.05 ? Math.max(0, -throttle) : Math.max(0, throttle);
  engine.load += (pull - engine.load) * ease(8);
  let share: number;
  if (speed < -0.05) {
    engine.gear = 1;
    share = Math.min(1, -speed / tuning.maxReverse) * 0.6;
  } else {
    const v = Math.min(1, speed / tuning.maxSpeed);
    // Down a little later than up, so the gearbox does not hunt around one speed.
    while (engine.gear < gears && v > shiftPoint(engine.gear, gears)) engine.gear += 1;
    while (engine.gear > 1 && v < shiftPoint(engine.gear - 1, gears) * 0.82) engine.gear -= 1;
    share = v / shiftPoint(engine.gear, gears);
  }
  // Standing with the foot down, the engine revs a little against the converter.
  const target = Math.max(idle * (1 + 0.7 * engine.load), idle + (shift - idle) * share * (0.75 + 0.25 * engine.load));
  engine.rpm += (target - engine.rpm) * ease(9);
}

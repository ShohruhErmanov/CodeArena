import { SURFACES } from "../physics/tyre";
import type { VehicleRuntime } from "../runtime";
import { flashing } from "../state/lights";

/**
 * What the car sounds like at one moment: loudness 0…1 and pitch of each voice, from the same engine, wheels and road that
 * move the car. Pure and without allocations, so it can be tested without sound. See docs/vehicles/VEHICLE_AUDIO_DESIGN.md.
 */
export interface CarMix {
  /** Cycles of the engine per second (a cycle is two turns): the note that its cylinders divide up. */
  cycleHz: number;
  /** Loudness of the whole engine, then the shares of its three characters: low, middle and high speed. */
  engine: number;
  low: number;
  mid: number;
  high: number;
  /** How open the throttle sounds: low-pass, Hz; and the breath of intake and exhaust. */
  brightness: number;
  breath: number;
  /** Tyres on the road, with the pitch of the road: low-pass, Hz. */
  road: number;
  roadHz: number;
  /** Water under the tyres, stones or snow under them, and wind. */
  hiss: number;
  crunch: number;
  wind: number;
  /** Rubber that slides on asphalt, with its pitch. */
  squeal: number;
  squealHz: number;
  /** Pads on the discs, and the chatter of anti-lock brakes. */
  brake: number;
  abs: boolean;
  horn: boolean;
  tick: boolean;
}

export const createMix = (): CarMix => ({
  cycleHz: 6, engine: 0, low: 1, mid: 0, high: 0, brightness: 200, breath: 0, road: 0, roadHz: 300, hiss: 0, crunch: 0, wind: 0, squeal: 0, squealHz: 1200, brake: 0, abs: false, horn: false, tick: false,
});

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const [DRY, WET, GRAVEL, GRASS, SLUSH, SNOW, ICE, MUD] = (["dry", "wet", "gravel", "grass", "slush", "snow", "ice", "mud"] as const).map((s) => SURFACES.indexOf(s)) as [number, number, number, number, number, number, number, number];

export function mixOf(car: Pick<VehicleRuntime, "engine" | "state" | "lights" | "horn" | "spec">, out: CarMix): CarMix {
  const { engine, state, spec } = car;
  const { wheels, brake, slide, sinceAbs } = state.chassis;
  const { idle, redline } = spec.profile.engine;
  const speed = Math.hypot(state.speed, slide);

  out.cycleHz = Math.max(3, engine.rpm / 120);
  const awake = clamp(engine.rpm / idle);
  const revs = clamp((engine.rpm - idle) / (redline - idle));
  out.engine = awake * (0.26 + 0.5 * engine.load + 0.24 * revs);
  // Equal power while one character hands over to the next.
  const upper = clamp((revs - 0.12) / 0.33) * (Math.PI / 2);
  const top = clamp((revs - 0.55) / 0.35) * (Math.PI / 2);
  out.low = Math.cos(upper);
  out.mid = Math.sin(upper) * Math.cos(top);
  out.high = Math.sin(upper) * Math.sin(top);
  // Closed throttle at speed (engine braking) is dull; an open one lets everything out.
  out.brightness = 190 + engine.rpm * 0.12 + engine.load * (500 + 1900 * revs);
  out.breath = awake * (0.12 + 0.88 * engine.load) * (0.15 + 0.85 * revs);

  let [hard, wet, loose, soft, squeal, slip] = [0, 0, 0, 0, 0, 0];
  for (const wheel of wheels) {
    const { shares, water } = wheel.road;
    hard += (shares[DRY]! + shares[WET]! + 0.5 * shares[ICE]!) / 4;
    wet += (shares[WET]! * clamp(water / 1.5 + 0.15) + shares[SLUSH]!) / 4;
    loose += shares[GRAVEL]! / 4;
    soft += (shares[SNOW]! + 0.5 * shares[GRASS]! + 0.6 * shares[MUD]!) / 4;
    if (wheel.use > 0.92 && wheel.load > 0) {
      const slides = clamp((wheel.use - 0.92) / 0.7) * clamp(wheel.sliding / 2.2);
      // Water takes the voice of rubber, snow and ice do not have one.
      squeal = Math.max(squeal, slides * (shares[DRY]! + 0.18 * shares[WET]!));
      slip = Math.max(slip, wheel.sliding * slides);
    }
  }
  const pace = clamp((speed / 32) ** 1.4);
  out.road = pace * (0.35 + 0.65 * hard);
  out.roadHz = 230 + 24 * Math.min(45, speed);
  out.hiss = clamp(speed / 20) * wet;
  out.crunch = clamp(speed / 9) * clamp(loose + 0.55 * soft) + clamp(slip / 8) * clamp(loose + soft) * 0.6;
  out.wind = clamp((speed - 12) / 45) ** 1.6;
  out.squeal = speed < 0.5 && slip < 1.5 ? 0 : clamp(squeal);
  // Faster rubber howls lower.
  out.squealHz = 1450 - 420 * clamp(slip / 14);
  out.brake = brake > 0.02 && speed > 0.4 ? brake * (0.25 + 0.75 * clamp(1 - speed / 12)) : 0;
  out.abs = sinceAbs < 0.15 && speed > 1.5;
  out.horn = car.horn;
  out.tick = flashing(car.lights);
  return out;
}

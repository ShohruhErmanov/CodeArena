import type { CollisionWorld } from "@/features/character/physics/collision";
import type { Aids } from "../physics/chassis";
import { settleContact, SURFACES, type RoadContact, type Surface } from "../physics/tyre";
import { createVehicleState, groundSpeed, stepVehicle, type RoadUnder, type StepSpec, type VehicleInput, type VehicleState } from "../physics/vehiclePhysics";

/** Driving tests on an endless flat road, as magazines do them; the tests and the validation report use the same ones. */
const STEP = 1 / 60;
const OPEN: CollisionWorld = { colliders: [], walkables: [], bounds: { minX: -1e6, maxX: 1e6, minZ: -1e6, maxZ: 1e6 } };

/** A road of one surface all over. */
export function roadOf(surface: Surface, water = 0, factors?: readonly number[]): RoadUnder {
  const index = SURFACES.indexOf(surface);
  return (_x, _z, out: RoadContact) => {
    out.shares.fill(0);
    out.shares[index] = 1;
    out.water = water;
    if (factors) out.factors = factors;
    settleContact(out);
  };
}

export interface TrialOptions {
  road?: RoadUnder;
  aids?: Readonly<Aids>;
}

const input: VehicleInput = { throttle: 0, steer: 0, handbrake: false };
export function step(state: VehicleState, spec: StepSpec, pedals: Partial<VehicleInput>, { road, aids }: TrialOptions = {}): void {
  Object.assign(input, { throttle: 0, steer: 0, handbrake: false }, pedals);
  stepVehicle(state, input, spec, STEP, OPEN, undefined, road, aids);
}

/** A car that rolls straight on at a speed, its wheels turning along. */
export function rolling(spec: StepSpec, speed: number): VehicleState {
  const state = createVehicleState(0, 0, 0);
  state.speed = speed;
  for (const wheel of state.chassis.wheels) wheel.omega = speed / spec.wheelRadius;
  return state;
}

export interface Acceleration {
  /** Seconds from a standstill to 30, 60 and 100 km/h; Infinity when it never got there. */
  to30: number;
  to60: number;
  to100: number;
  to60mph: number;
  /** km/h after two and a half minutes of full throttle. */
  top: number;
  /** Largest forward acceleration, m/s², and the gears used. */
  peak: number;
  gears: number[];
}

export function accelerate(spec: StepSpec, options: TrialOptions = {}): Acceleration {
  const s = createVehicleState(0, 0, 0);
  const out: Acceleration = { to30: Infinity, to60: Infinity, to100: Infinity, to60mph: Infinity, top: 0, peak: 0, gears: [] };
  for (let t = STEP; t < 150; t += STEP) {
    step(s, spec, { throttle: 1 }, options);
    const kmh = s.speed * 3.6;
    if (kmh >= 30) out.to30 = Math.min(out.to30, t);
    if (kmh >= 60) out.to60 = Math.min(out.to60, t);
    if (kmh >= 96.56) out.to60mph = Math.min(out.to60mph, t);
    if (kmh >= 100) out.to100 = Math.min(out.to100, t);
    out.peak = Math.max(out.peak, s.longAccel);
    if (out.gears.at(-1) !== s.chassis.drive.gear) out.gears.push(s.chassis.drive.gear);
  }
  out.top = s.speed * 3.6;
  return out;
}

/** Metres from full pedal at `kmh` to a stop; Infinity when it does not stop within two minutes. */
export function brakeFrom(spec: StepSpec, kmh: number, options: TrialOptions = {}): number {
  const s = rolling(spec, kmh / 3.6);
  for (let t = 0; t < 120; t += STEP) {
    step(s, spec, { throttle: s.speed > 0.31 ? -1 : 0 }, options);
    if (s.speed <= 0.02) return Math.hypot(s.x, s.z);
  }
  return Infinity;
}

export interface Corner {
  /** Largest lateral acceleration held for half a second, g. */
  grip: number;
  /** Largest angle between where the car points and where it goes, degrees. */
  drift: number;
  /** Front and rear tyre use at the end: which end lets go first. */
  front: number;
  rear: number;
  speed: number;
}

/** Turns harder and harder at a steady speed, as on a skidpad. */
export function corner(spec: StepSpec, kmh: number, options: TrialOptions = {}, seconds = 9): Corner {
  const s = rolling(spec, kmh / 3.6);
  let [grip, drift, held] = [0, 0, 0];
  for (let t = 0; t < seconds; t += STEP) {
    step(s, spec, { throttle: s.speed * 3.6 < kmh ? 0.6 : 0, steer: Math.min(1, t / (seconds * 0.7)) }, options);
    held += (Math.abs(s.ay) / 9.81 - held) * (STEP / 0.5);
    grip = Math.max(grip, held);
    drift = Math.max(drift, Math.abs(Math.atan2(s.chassis.slide, s.speed)) * (180 / Math.PI));
  }
  const [fl, fr, rl, rr] = s.chassis.wheels;
  return { grip, drift, front: Math.max(fl.use, fr.use), rear: Math.max(rl.use, rr.use), speed: groundSpeed(s) * 3.6 };
}

import { groundHeightAt, resolveCircle, terrainAt, type CollisionWorld } from "@/features/character/physics/collision";
import type { VehicleSpec } from "../config/vehicles";
import type { VehicleProfile } from "../config/profiles";
import { ALL_ON, createChassis, GRAVITY, haltChassis, layoutOf, pitchPerG, stepChassis, type Aids, type Chassis, type Controls, type WheelState } from "./chassis";
import type { RoadContact } from "./tyre";

/**
 * A car as a whole, pure TypeScript (no three.js), stepped at a fixed rate. The forces come from the chassis (four tyres,
 * engine, brakes: chassis.ts, tyre.ts, powertrain.ts); this file turns the keys into pedals and hands on the wheel, moves
 * the car, keeps it on the ground and out of walls, and lets the body move on its springs. See
 * docs/vehicles/REALISTIC_VEHICLE_PHYSICS.md.
 */
export interface VehicleState {
  x: number;
  z: number;
  /** Heading: the car faces (sin yaw, 0, cos yaw). It need not move there: see chassis.slide. */
  yaw: number;
  /** Ground height under the car (drawn paving). */
  y: number;
  /** Signed forward speed, m/s. */
  speed: number;
  /** Front wheel angle, radians (positive turns left, toward +X of the car). */
  steer: number;
  /** Heading change rate, rad/s. */
  yawRate: number;
  /** Tyres, engine and pedals. */
  chassis: Chassis;
  /** Body sway: pitch (nose down positive), roll (lean right positive), with their rates. */
  pitch: number;
  pitchRate: number;
  roll: number;
  rollRate: number;
  /** Body above (+) or below (−) its rest height on the springs, metres, its rate, and its acceleration. */
  heave: number;
  heaveRate: number;
  heaveAccel: number;
  /** How fast the ground under the car rises, m/s (the last step's), and metres driven (for the road's roughness). */
  climb: number;
  travelled: number;
  /** Lie of the ground under the wheels, radians: nose down positive, left side up positive. */
  incline: number;
  bank: number;
  /** Accelerations of the last step (m/s²), and smoothed ones that the driver's body reacts to. */
  ax: number;
  ay: number;
  longAccel: number;
  latAccel: number;
  /** Seconds since the last impact; Infinity when none. */
  sinceImpact: number;
  impact: number;
  /** Seconds S has been held at a standstill: reverse engages after REVERSE_DELAY, as in a real gearbox. */
  brakeHold: number;
}

export const REVERSE_DELAY = 0.25;
/** Nobody drives faster than this backwards, m/s. */
export const MAX_REVERSE = 7;

export interface VehicleInput {
  /** -1…1: positive accelerates (W), negative brakes / reverses (S). */
  throttle: number;
  /** -1…1: positive steers left (A), negative right (D). */
  steer: number;
  handbrake: boolean;
}

export const IDLE_INPUT: VehicleInput = Object.freeze({ throttle: 0, steer: 0, handbrake: false });
/** Nobody at the wheel: a car that was still creeping when its driver got out stops at once. */
export const PARKED_INPUT: VehicleInput = Object.freeze({ throttle: 0, steer: 0, handbrake: true });

export function createVehicleState(x: number, z: number, yaw: number, y = 0): VehicleState {
  return {
    x, z, yaw, y, speed: 0, steer: 0, yawRate: 0, chassis: createChassis(), pitch: 0, pitchRate: 0, roll: 0, rollRate: 0, heave: 0, heaveRate: 0, heaveAccel: 0,
    climb: 0, travelled: 0, incline: 0, bank: 0, ax: 0, ay: 0, longAccel: 0, latAccel: 0, sinceImpact: Infinity, impact: 0, brakeHold: 0,
  };
}

/** Stops the car where it is. */
export function haltVehicle(state: VehicleState): void {
  state.speed = state.yawRate = state.ax = state.ay = 0;
  haltChassis(state.chassis);
}

/** Speed over the ground in any direction, m/s. */
export const groundSpeed = (state: VehicleState): number => Math.hypot(state.speed, state.chassis.slide);

/** Peak friction under the car at present, its tyres and any water counted: what braking and turning can use at most. */
export function gripOf(state: VehicleState, profile: VehicleProfile): number {
  let grip = 0;
  for (const wheel of state.chassis.wheels) grip += (wheel.road.grip * (1 - wheel.afloat)) / 4;
  return grip * profile.tyre.grip;
}

/**
 * How far a driver turns the front wheels at a given speed: full lock when parking; at speed as much as the bend the tyres
 * can hold needs, and the slip they grip best with on top. Keys know only "left" and "right"; this is the feeling in the
 * hands that they lack. On ice it is still possible to steer too much.
 */
export function steerLimit(profile: VehicleProfile, speed: number, wheelbase: number, grip = profile.tyre.grip): number {
  const v2 = speed * speed;
  if (v2 < 1e-6) return profile.steering.lock;
  // Backwards the steered wheels follow instead of leading: a driver keeps well below the limit.
  if (speed < 0) return Math.min(profile.steering.lock, Math.atan((grip * 0.4 * GRAVITY * wheelbase) / v2));
  const felt = profile.tyre.grip * 0.25 + grip * 0.75;
  return Math.min(profile.steering.lock, Math.atan((felt * GRAVITY * wheelbase) / v2) + 0.08);
}

const approach = (value: number, target: number, rate: number): number => (value < target ? Math.min(target, value + rate) : Math.max(target, value - rate));
const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Hands: toward the wanted angle, more slowly at speed; back faster, because the castor of the wheels helps. */
function steer(state: VehicleState, input: VehicleInput, spec: StepSpec, dt: number): void {
  const p = spec.profile;
  const limit = steerLimit(p, state.speed, spec.wheelbase, gripOf(state, p));
  let target = clamp(input.steer, -1, 1) * limit;
  if (state.speed > 4) {
    // The castor turns the wheels toward where the car really goes: a driver lets it, and that catches a slide.
    const out = Math.atan2(state.chassis.slide - state.yawRate * layoutOf(spec).rear, state.speed);
    const past = Math.abs(out) - 0.07;
    if (past > 0) target = clamp(target + Math.sign(out) * past * 1.1, -p.steering.lock, p.steering.lock);
  }
  const back = Math.abs(target) < Math.abs(state.steer) || target * state.steer < 0;
  state.steer = approach(state.steer, target, (back ? 1.7 : 1) * (p.steering.rate / (1 + Math.abs(state.speed) / 28)) * dt);
}

const controls: Controls = { gas: 0, brake: 0, reverse: false, handbrake: false };

/** What the keys mean at this speed. */
function readPedals(state: VehicleState, input: VehicleInput, dt: number): Controls {
  const { throttle } = input;
  const v = state.speed;
  state.brakeHold = throttle < 0 && Math.abs(v) < 0.3 ? state.brakeHold + dt : 0;
  controls.gas = controls.brake = 0;
  controls.handbrake = input.handbrake;
  const backwards = v < -0.05 || state.brakeHold >= REVERSE_DELAY;
  controls.reverse = throttle < 0 ? backwards && v < 0.3 : v < -0.3 && state.chassis.drive.gear < 0;
  if (throttle > 0) {
    if (v < -0.3) controls.brake = throttle; // rolling backwards: W brakes first
    else controls.gas = throttle;
  } else if (throttle < 0) {
    if (controls.reverse) controls.gas = -throttle * 0.6 * clamp((MAX_REVERSE + v) / 1.5, 0, 1);
    else controls.brake = -throttle;
  } else if (Math.abs(v) < 2.5 && !input.handbrake) {
    // Rolling out with no key pressed: a light foot on the brake, instead of the creeping of an automatic gearbox.
    controls.brake = 0.12;
  }
  return controls;
}

/** Footprint circles: radius and offsets along the car's axis. */
export function footprint(spec: Pick<VehicleSpec, "length" | "width">): { radius: number; offsets: number[] } {
  const radius = (spec.width / 2) * 0.88;
  const reach = spec.length / 2 - radius;
  return { radius, offsets: [reach, reach / 3, -reach / 3, -reach] };
}

/** True when a point is somewhere a car cannot be: the raised plaza deck. */
function blockedGround(world: CollisionWorld, x: number, z: number): boolean {
  return groundHeightAt(world, x, z) - terrainAt(world, x, z) > 0.15;
}

/** Colliders the car ignores (its own footprint in the dynamic list). */
function withoutSelf(world: CollisionWorld, selfPrefix: string): CollisionWorld {
  return { ...world, colliders: world.colliders.filter((c) => !c.id.startsWith(selfPrefix)) };
}

export interface StepResult {
  collided: boolean;
}

export type StepSpec = Pick<VehicleSpec, "profile" | "wheelbase" | "wheelRadius" | "wheels" | "length" | "width">;
/** Writes what a tyre at a place stands on. Without one every road is dry asphalt. */
export type RoadUnder = (x: number, z: number, out: RoadContact) => void;
const FLAT = () => 0;

/**
 * Advances the car by dt seconds (use a fixed step). `world` should already exclude this car's own colliders (see
 * `worldFor`); groundAt returns the drawn ground height, road what the tyres stand on.
 */
export function stepVehicle(
  state: VehicleState,
  input: VehicleInput,
  spec: StepSpec,
  dt: number,
  world: CollisionWorld,
  groundAt: (x: number, z: number) => number = FLAT,
  road?: RoadUnder,
  aids: Readonly<Aids> = ALL_ON,
): StepResult {
  const { chassis } = state;
  const { profile } = spec;
  const layout = layoutOf(spec);
  if (road) for (let i = 0; i < 4; i += 1) road(wheelX(state, spec, i), wheelZ(state, spec, i), chassis.wheels[i]!.road);

  steer(state, input, spec, dt);
  const pedals = readPedals(state, input, dt);
  const before = state.speed;
  const { ax, ay } = stepChassis(chassis, state, pedals, spec, aids, state, state.heaveAccel, dt);
  state.ax = ax;
  state.ay = ay;
  // Braking through zero stops at zero, and a car that is held stays where it is as long as the tyres hold it on the slope.
  const held = pedals.handbrake || (pedals.brake > 0 && pedals.gas === 0);
  const slope = Math.abs(Math.sin(state.incline)) + Math.abs(Math.sin(state.bank));
  if (held && slope < gripOf(state, profile) * 0.8 && Math.abs(chassis.slide) < 0.25 && (Math.abs(state.speed) < 0.12 || before * state.speed < 0)) haltVehicle(state);

  const [px, pz] = [state.x, state.z];
  state.yaw += state.yawRate * dt;
  const [fx, fz] = [Math.sin(state.yaw), Math.cos(state.yaw)];
  // The model's origin is not the centre of mass: while the car turns it moves sideways a little of its own.
  const aside = chassis.slide - state.yawRate * layout.ahead;
  const [dx, dz] = [(fx * state.speed + fz * aside) * dt, (fz * state.speed - fx * aside) * dt];
  // A fast car is moved in parts, so that it cannot jump through a thin wall between two steps.
  const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.45));
  let collided = false;
  for (let i = 0; i < parts && !collided; i += 1) {
    state.x += dx / parts;
    state.z += dz / parts;
    collided = resolveFootprint(state, spec, world, px, pz);
  }
  if (collided) bounce(state, layout.yawInertia / profile.mass);
  else state.sinceImpact += dt;

  followGround(state, spec, groundAt, dt);
  followSlope(state, spec, world, dt);
  sway(state, spec, dt);
  return { collided };
}

/** Where a wheel stands in the world. */
export function wheelX(state: Pick<VehicleState, "x" | "yaw">, spec: Pick<VehicleSpec, "wheels">, i: number): number {
  const [left, , ahead] = spec.wheels[ORDER[i]!].pivot;
  return state.x + Math.sin(state.yaw) * ahead + Math.cos(state.yaw) * left;
}
export function wheelZ(state: Pick<VehicleState, "z" | "yaw">, spec: Pick<VehicleSpec, "wheels">, i: number): number {
  const [left, , ahead] = spec.wheels[ORDER[i]!].pivot;
  return state.z + Math.cos(state.yaw) * ahead - Math.sin(state.yaw) * left;
}
/** Order of the wheels in the chassis. */
export const ORDER = ["fl", "fr", "rl", "rr"] as const;

/** The body on its springs: it leans to what the accelerations ask for, and to the wheels that stand higher than the others. */
function sway(state: VehicleState, spec: StepSpec, dt: number): void {
  const { frequency, damping, roll } = spec.profile.suspension;
  const k = 1 - Math.exp(-dt * 10);
  state.longAccel += (state.ax - state.longAccel) * k;
  state.latAccel += (state.ay - state.latAccel) * k;
  const [fl, fr, rl, rr] = state.chassis.wheels as [WheelState, WheelState, WheelState, WheelState];
  const w = 2 * Math.PI * frequency;
  const track = 2 * layoutOf(spec).half;
  const pitchTarget = (-state.ax / GRAVITY) * pitchPerG(spec) + (rl.lift + rr.lift - fl.lift - fr.lift) / 2 / spec.wheelbase;
  const rollTarget = ((state.ay / GRAVITY) * roll * Math.PI) / 180 + (fl.lift + rl.lift - fr.lift - rr.lift) / 2 / track;
  state.pitchRate += ((pitchTarget - state.pitch) * w * w - state.pitchRate * 2 * damping * w) * dt;
  state.pitch += state.pitchRate * dt;
  state.rollRate += ((rollTarget - state.roll) * w * w - state.rollRate * 2 * damping * w) * dt;
  state.roll += state.rollRate * dt;
}

/** A jump of the ground larger than this is a new place (reset, parking), not a bump. */
const TELEPORT = 0.6;
/** Vertical push of an ordinary road's unevenness at full effect, m/s²; loose ground is rougher. */
const ROAD_ROUGHNESS = 0.9;

/**
 * Every wheel climbs a kerb over a few steps instead of at once; the body, on its springs, comes after: it feels the change
 * of the climbing rate, so a kerb or the foot of a hill jolts it and a steady slope does not.
 */
function followGround(state: VehicleState, spec: StepSpec, groundAt: (x: number, z: number) => number, dt: number): void {
  const { wheels } = state.chassis;
  const { frequency, damping, travel } = spec.profile.suspension;
  const speed = Math.abs(state.speed);
  const reach = (1.2 + speed * 0.6) * dt;
  const middle = groundAt(state.x, state.z);
  if (Math.abs(middle - state.y) > TELEPORT) {
    state.y = middle;
    state.heave = state.heaveRate = state.heaveAccel = state.climb = 0;
    for (const wheel of wheels) wheel.lift = 0;
    return;
  }
  // Heights of the wheels above the plane the car lies in; their mean is the height of the car itself.
  let mean = 0;
  let loose = 0;
  for (let i = 0; i < 4; i += 1) {
    const [left, , ahead] = spec.wheels[ORDER[i]!].pivot;
    const plane = Math.sin(state.bank) * left - Math.sin(state.incline) * ahead;
    const wheel = wheels[i]!;
    const ground = groundAt(wheelX(state, spec, i), wheelZ(state, spec, i)) - plane;
    const from = state.y + wheel.lift;
    // A wheel over an edge hangs in its springs; it does not fall off a wall.
    wheel.lift = from + clamp(clamp(ground, middle - 0.25, middle + 0.25) - from, -reach, reach);
    mean += wheel.lift / 4;
    loose += (wheel.road.shares[2]! + wheel.road.shares[3]! + wheel.road.shares[4]! * 0.4 + wheel.road.shares[5]! * 0.4) / 4;
  }
  for (const wheel of wheels) wheel.lift -= mean;
  const climb = (mean - state.y) / dt;
  state.y = mean;
  state.heaveRate -= climb - state.climb;
  state.climb = climb;
  state.travelled += state.speed * dt;
  const at = state.travelled;
  const rough = ROAD_ROUGHNESS * (1 + 2.2 * loose) * Math.min(1, speed / 14) * (Math.sin(at * 1.3) + 0.6 * Math.sin(at * 3.1 + 1) + 0.3 * Math.sin(at * 6.7 + 2));
  const w = 2 * Math.PI * frequency;
  state.heaveAccel = clamp(rough - state.heave * w * w - state.heaveRate * 2 * damping * w, -8, 12);
  state.heaveRate += state.heaveAccel * dt;
  state.heave += state.heaveRate * dt;
  if (Math.abs(state.heave) > travel) {
    state.heave = Math.sign(state.heave) * travel; // on the bump stop
    state.heaveRate = 0;
  }
}

/** Tilts the car with the terrain, softly enough that a kerb does not jerk it. The old city is flat: no tilt there. */
function followSlope(state: VehicleState, spec: Pick<VehicleSpec, "wheelbase" | "width">, world: CollisionWorld, dt: number): void {
  const fx = Math.sin(state.yaw);
  const fz = Math.cos(state.yaw);
  const [long, wide] = [spec.wheelbase / 2, spec.width / 2];
  const rise = terrainAt(world, state.x + fx * long, state.z + fz * long) - terrainAt(world, state.x - fx * long, state.z - fz * long);
  // The car's left is its own +X.
  const lean = terrainAt(world, state.x + fz * wide, state.z - fx * wide) - terrainAt(world, state.x - fz * wide, state.z + fx * wide);
  const k = 1 - Math.exp(-dt * 10);
  state.incline += (-Math.atan2(rise, spec.wheelbase) - state.incline) * k;
  state.bank += (Math.atan2(lean, spec.width) - state.bank) * k;
}

/** Where the last hit came from: its direction in the world, and how far ahead of the middle of the car it was. */
const hit = { nx: 0, nz: 0, at: 0 };

/** Pushes the car's footprint out of colliders and off the raised deck; true if anything was hit. */
function resolveFootprint(state: VehicleState, spec: Pick<VehicleSpec, "length" | "width">, world: CollisionWorld, previousX: number, previousZ: number): boolean {
  const { radius, offsets } = footprint(spec);
  const fx = Math.sin(state.yaw);
  const fz = Math.cos(state.yaw);
  let collided = false;
  let [nx, nz, at, all] = [0, 0, 0, 0];
  for (let pass = 0; pass < 3; pass += 1) {
    let pushX = 0;
    let pushZ = 0;
    let hits = 0;
    for (const o of offsets) {
      const cx = state.x + fx * o;
      const cz = state.z + fz * o;
      if (blockedGround(world, cx, cz)) {
        // Straight back to where it came from.
        const [bx, bz] = [previousX - state.x, previousZ - state.z];
        const d = Math.hypot(bx, bz) || 1;
        state.x = previousX;
        state.z = previousZ;
        [hit.nx, hit.nz, hit.at] = [bx / d, bz / d, 0];
        return true;
      }
      const r = resolveCircle(world, cx, cz, radius, terrainAt(world, cx, cz), 0.35);
      if (r.collided) {
        const [ox, oz] = [r.x - cx, r.z - cz];
        const depth = Math.hypot(ox, oz);
        pushX += ox;
        pushZ += oz;
        at += o * depth;
        all += depth;
        hits += 1;
      }
    }
    if (hits === 0) break;
    collided = true;
    nx += pushX;
    nz += pushZ;
    state.x += pushX / hits;
    state.z += pushZ / hits;
  }
  const b = world.bounds;
  const margin = spec.length / 2;
  const cx = clamp(state.x, b.minX + margin, b.maxX - margin);
  const cz = clamp(state.z, b.minZ + margin, b.maxZ - margin);
  if (cx !== state.x || cz !== state.z) {
    collided = true;
    nx += cx - state.x;
    nz += cz - state.z;
  }
  state.x = cx;
  state.z = cz;
  if (collided) {
    const d = Math.hypot(nx, nz);
    [hit.nx, hit.nz, hit.at] = d > 1e-9 ? [nx / d, nz / d, all > 0 ? at / all : 0] : [-fx * Math.sign(state.speed), -fz * Math.sign(state.speed), 0];
  }
  return collided;
}

/** Part of the speed into an obstacle that comes back, and what scraping along it costs. Estimated. */
const BOUNCE = 0.12;
const SCRAPE = 0.3;

/** A hit takes the speed into the obstacle and turns the car about the place that was hit; the speed along it mostly stays. */
function bounce(state: VehicleState, inertiaPerMass: number): void {
  const { chassis } = state;
  const [fx, fz] = [Math.sin(state.yaw), Math.cos(state.yaw)];
  const [forward, left] = [hit.nx * fx + hit.nz * fz, hit.nx * fz - hit.nz * fx];
  // Speed of the place that was hit, into the obstacle.
  const into = state.speed * forward + (chassis.slide + state.yawRate * hit.at) * left;
  state.impact = Math.min(1, Math.max(0, -into) / 8);
  if (into >= 0) return;
  state.sinceImpact = 0;
  const lever = hit.at * left;
  const push = (-(1 + BOUNCE) * into) / (1 + (lever * lever) / inertiaPerMass);
  const along = -state.speed * left + chassis.slide * forward;
  const scrape = -Math.sign(along) * Math.min(Math.abs(along), push * SCRAPE);
  state.speed += push * forward - scrape * left;
  chassis.slide += push * left + scrape * forward;
  state.yawRate = clamp(state.yawRate + (push * lever) / inertiaPerMass, -2.5, 2.5);
}

const views = new WeakMap<CollisionWorld, Map<string, CollisionWorld>>();

/**
 * The world as one car sees it: everything except its own footprint colliders. Cached per world, so the
 * frame loop does not filter the collider list every step (the collider objects themselves move in place).
 */
export function worldFor(world: CollisionWorld, colliderPrefix: string): CollisionWorld {
  let byPrefix = views.get(world);
  if (!byPrefix) views.set(world, (byPrefix = new Map()));
  let view = byPrefix.get(colliderPrefix);
  if (!view) byPrefix.set(colliderPrefix, (view = withoutSelf(world, colliderPrefix)));
  return view;
}

/** Steering-wheel angle for drawing. */
export function steeringWheelAngle(state: Pick<VehicleState, "steer">, profile: VehicleProfile): number {
  return state.steer * profile.steering.ratio;
}

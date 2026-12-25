import { groundHeightAt, resolveCircle, terrainAt, type CollisionWorld } from "@/features/character/physics/collision";
import type { VehicleSpec, VehicleTuning } from "../config/vehicles";

/**
 * Arcade-simulation car model, pure TypeScript (no three.js), stepped at a fixed rate:
 * - bicycle-model steering: the yaw rate the wheels ask for (v / wheelbase · tan δ, reduced by understeer at speed)
 *   is reached through the car's yaw inertia, so turns build up and unwind instead of snapping; the steering
 *   range shrinks to what the tyres hold, and the wheel turns more slowly at speed and returns to centre,
 * - longitudinal: engine pull fading toward top speed, progressive service brake, reverse only from a standstill,
 *   rolling resistance and air drag, a handbrake that also lets the rear step out a little,
 * - body: pitch and roll from the accelerations, and up and down with the ground, through the car's own springs and
 *   dampers (suspension feel); the wheels follow the ground, the body follows the wheels,
 * - collisions: the footprint as three circles along the car, pushed out of the world's colliders with the
 *   character's own resolveCircle; a hit kills most of the speed instead of passing through.
 */
export interface VehicleState {
  x: number;
  z: number;
  /** Heading: the car faces (sin yaw, 0, cos yaw). */
  yaw: number;
  /** Ground height under the car (drawn paving). */
  y: number;
  /** Signed forward speed, m/s. */
  speed: number;
  /** Front wheel angle, radians (positive turns left, toward +X of the car). */
  steer: number;
  /** Heading change rate, rad/s (follows the steering through the yaw response). */
  yawRate: number;
  /** Wheel roll angle, radians (for drawing). */
  spin: number;
  /** Body sway: pitch (nose down positive), roll (lean right positive), with their rates. */
  pitch: number;
  pitchRate: number;
  roll: number;
  rollRate: number;
  /** Body above (+) or below (−) its rest height on the springs, metres, and its rate. */
  heave: number;
  heaveRate: number;
  /** How fast the ground under the car rises, m/s (the last step's), and metres driven (for the road's roughness). */
  climb: number;
  travelled: number;
  /** Lie of the ground under the wheels, radians: nose down positive, left side up positive. */
  incline: number;
  bank: number;
  /** Smoothed accelerations (m/s²) the HUD and the driver's body react to. */
  longAccel: number;
  latAccel: number;
  /** Seconds since the last impact (for camera shake and sound later); Infinity when none. */
  sinceImpact: number;
  impact: number;
  /** Seconds S has been held at a standstill: reverse engages after REVERSE_DELAY, as in a real gearbox. */
  brakeHold: number;
}

export const REVERSE_DELAY = 0.25;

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
  return { x, z, yaw, y, speed: 0, steer: 0, yawRate: 0, spin: 0, pitch: 0, pitchRate: 0, roll: 0, rollRate: 0, heave: 0, heaveRate: 0, climb: 0, travelled: 0, incline: 0, bank: 0, longAccel: 0, latAccel: 0, sinceImpact: Infinity, impact: 0, brakeHold: 0 };
}

/**
 * Steering range at a given speed: full lock when parking; at speed, only as much as the tyres can hold
 * (lateral acceleration v² · tan δ / L ≤ grip), so a fast car turns wide instead of spinning on the spot.
 */
export function steerLimit(tuning: VehicleTuning, speed: number, wheelbase: number): number {
  const v2 = speed * speed;
  if (v2 < 1e-6) return tuning.maxSteer;
  return Math.min(tuning.maxSteer, Math.atan((tuning.grip * wheelbase) / v2));
}

function approach(value: number, target: number, rate: number): number {
  return value < target ? Math.min(target, value + rate) : Math.max(target, value - rate);
}

/** Longitudinal acceleration for the current input and speed (before drag). */
export function driveAcceleration(tuning: VehicleTuning, speed: number, input: VehicleInput, reverseArmed = true): number {
  const { throttle } = input;
  let a = 0;
  if (throttle > 0) {
    if (speed < -0.3) a = tuning.brake * throttle; // rolling backwards: W brakes first
    else a = tuning.acceleration * throttle * Math.max(0, 1 - speed / tuning.maxSpeed);
  } else if (throttle < 0) {
    if (speed > 0.3) a = -tuning.brake * -throttle;
    else if (reverseArmed || speed < -0.05) a = -tuning.reverseAcceleration * -throttle * Math.max(0, 1 + speed / tuning.maxReverse);
  }
  if (input.handbrake) a -= Math.sign(speed) * tuning.handbrake;
  return a;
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

/**
 * Advances the car by dt seconds (use a fixed step). `world` should already exclude this car's own colliders
 * (see `worldFor`); groundAt returns the drawn ground height for the body.
 */
export function stepVehicle(
  state: VehicleState,
  input: VehicleInput,
  spec: Pick<VehicleSpec, "tuning" | "wheelbase" | "wheelRadius" | "length" | "width">,
  dt: number,
  world: CollisionWorld,
  groundAt: (x: number, z: number) => number = () => 0,
): StepResult {
  const t = spec.tuning;
  const previousSpeed = state.speed;

  // Steering: toward the input within the speed-dependent range; back to centre when released.
  const limit = steerLimit(t, state.speed, spec.wheelbase);
  const target = Math.max(-1, Math.min(1, input.steer)) * limit;
  // Hands turn the wheel more slowly at speed; self-centring stays brisk.
  const rate = input.steer === 0 ? t.steerReturn : t.steerRate / (1 + Math.abs(state.speed) / 15);
  state.steer = approach(state.steer, target, rate * dt);
  state.steer = Math.max(-limit, Math.min(limit, state.steer));

  // Speed.
  state.brakeHold = input.throttle < 0 && Math.abs(state.speed) < 0.3 ? state.brakeHold + dt : 0;
  let a = driveAcceleration(t, state.speed, input, state.brakeHold >= REVERSE_DELAY);
  const resist = t.rolling + t.drag * state.speed * state.speed;
  const coasting = input.throttle === 0 && !input.handbrake;
  let next = state.speed + a * dt;
  // Resistance never reverses the car; it only slows it to a stop.
  if (state.speed > 0) next = Math.max(0, next - resist * dt);
  else if (state.speed < 0) next = Math.min(0, next + resist * dt);
  // Braking through zero stops at zero (S needs a fresh press from a standstill to reverse: see driveAcceleration).
  if ((previousSpeed > 0 && next < 0 && input.throttle <= 0) || (previousSpeed < 0 && next > 0 && input.throttle >= 0)) next = 0;
  if (input.handbrake && Math.abs(next) < 0.4) next = 0;
  if (coasting && Math.abs(next) < 0.05) next = 0; // no creeping, no jitter at rest
  next = Math.max(-t.maxReverse, Math.min(t.maxSpeed, next));
  state.speed = next;
  a = (state.speed - previousSpeed) / dt;

  // Heading: bicycle model with understeer, reached through the yaw response (the car's rotational inertia);
  // the handbrake lets the rear step out a little at speed.
  const slide = input.handbrake && Math.abs(state.speed) > 6 ? 1.3 : 1;
  const wanted = ((state.speed / spec.wheelbase) * Math.tan(state.steer) * slide) / (1 + t.understeer * state.speed * state.speed);
  state.yawRate += (wanted - state.yawRate) * (1 - Math.exp(-dt * t.yawResponse));
  if (state.speed === 0) state.yawRate = 0;
  const yawRate = state.yawRate;
  state.yaw += yawRate * dt;

  // Move, then resolve the footprint against the world.
  const previous = { x: state.x, z: state.z };
  state.x += Math.sin(state.yaw) * state.speed * dt;
  state.z += Math.cos(state.yaw) * state.speed * dt;
  const collided = resolveFootprint(state, spec, world, previous);
  if (collided) {
    state.impact = Math.min(1, Math.abs(state.speed) / 8);
    state.sinceImpact = 0;
    state.speed *= -0.15; // a small bounce instead of passing through
  } else {
    state.sinceImpact += dt;
  }

  state.spin = (state.spin + (state.speed / spec.wheelRadius) * dt) % (Math.PI * 2);
  const { suspension } = t;
  followGround(state, groundAt(state.x, state.z), suspension, dt);
  followSlope(state, spec, world, dt);

  // Body sway: smoothed accelerations drive a damped spring.
  const lateral = state.speed * yawRate;
  const k = 1 - Math.exp(-dt * 8);
  state.longAccel += (a - state.longAccel) * k;
  state.latAccel += (lateral - state.latAccel) * k;
  const { stiffness, damping } = suspension;
  const pitchTarget = -state.longAccel * t.pitchPerG; // braking (negative a) dips the nose (positive pitch)
  const rollTarget = state.latAccel * t.rollPerG;
  state.pitchRate += ((pitchTarget - state.pitch) * stiffness - state.pitchRate * damping) * dt;
  state.pitch += state.pitchRate * dt;
  state.rollRate += ((rollTarget - state.roll) * stiffness - state.rollRate * damping) * dt;
  state.roll += state.rollRate * dt;
  return { collided };
}

/** A jump of the ground larger than this is a new place (reset, parking), not a bump. */
const TELEPORT = 0.6;
/** Vertical push of an ordinary road's unevenness at full effect, m/s². */
const ROAD_ROUGHNESS = 0.9;

/**
 * Wheels climb a kerb over a few steps instead of at once; the body, on its springs, comes after: it feels the change of
 * the climbing rate, so a kerb or the foot of a hill jolts it and a steady slope does not.
 */
function followGround(state: VehicleState, ground: number, suspension: VehicleTuning["suspension"], dt: number): void {
  const gap = ground - state.y;
  if (Math.abs(gap) > TELEPORT) {
    state.y = ground;
    state.heave = state.heaveRate = state.climb = 0;
    return;
  }
  const speed = Math.abs(state.speed);
  const reach = (1.2 + speed * 0.6) * dt;
  const rise = Math.max(-reach, Math.min(reach, gap));
  state.y += rise;
  const climb = rise / dt;
  state.heaveRate -= climb - state.climb;
  state.climb = climb;
  state.travelled += state.speed * dt;
  const at = state.travelled;
  const rough = ROAD_ROUGHNESS * Math.min(1, speed / 14) * (Math.sin(at * 1.3) + 0.6 * Math.sin(at * 3.1 + 1) + 0.3 * Math.sin(at * 6.7 + 2));
  state.heaveRate += (rough - state.heave * suspension.stiffness - state.heaveRate * suspension.damping) * dt;
  state.heave += state.heaveRate * dt;
  if (Math.abs(state.heave) > suspension.travel) {
    state.heave = Math.sign(state.heave) * suspension.travel; // on the bump stop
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

/** Pushes the car's footprint out of colliders and off the raised deck; true if anything was hit. */
function resolveFootprint(
  state: VehicleState,
  spec: Pick<VehicleSpec, "length" | "width">,
  world: CollisionWorld,
  previous: { x: number; z: number },
): boolean {
  const { radius, offsets } = footprint(spec);
  const fx = Math.sin(state.yaw);
  const fz = Math.cos(state.yaw);
  let collided = false;
  for (let pass = 0; pass < 3; pass += 1) {
    let pushX = 0;
    let pushZ = 0;
    let hits = 0;
    for (const o of offsets) {
      const cx = state.x + fx * o;
      const cz = state.z + fz * o;
      if (blockedGround(world, cx, cz)) {
        state.x = previous.x;
        state.z = previous.z;
        return true;
      }
      const r = resolveCircle(world, cx, cz, radius, terrainAt(world, cx, cz), 0.35);
      if (r.collided) {
        pushX += r.x - cx;
        pushZ += r.z - cz;
        hits += 1;
      }
    }
    if (hits === 0) break;
    collided = true;
    state.x += pushX / hits;
    state.z += pushZ / hits;
  }
  const b = world.bounds;
  const margin = spec.length / 2;
  const cx = Math.max(b.minX + margin, Math.min(b.maxX - margin, state.x));
  const cz = Math.max(b.minZ + margin, Math.min(b.maxZ - margin, state.z));
  if (cx !== state.x || cz !== state.z) collided = true;
  state.x = cx;
  state.z = cz;
  return collided;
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

/** Front wheel and steering-wheel angles for drawing. */
export function steeringWheelAngle(state: VehicleState, tuning: VehicleTuning): number {
  return state.steer * tuning.steeringRatio;
}

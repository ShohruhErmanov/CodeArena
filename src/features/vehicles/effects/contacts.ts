import { SURFACES } from "../physics/tyre";
import { ORDER, wheelX, wheelZ, type StepSpec, type VehicleState } from "../physics/vehiclePhysics";
import type { WheelState } from "../physics/chassis";

/**
 * What the tyres leave behind: marks on the ground and what they throw into the air. Fed by the fixed step with the state
 * the forces came from; drawn by TyreEffects. Everything sits in fixed arrays, so driving allocates nothing and the oldest
 * mark makes room for the newest. See docs/vehicles/TIRE_MARK_SYSTEM.md.
 */
export const TRACES = ["rubber", "wet", "snow", "slush", "ice", "gravel", "earth"] as const;
export type Trace = (typeof TRACES)[number];
/** Seconds until a trace has faded: water closes at once, rubber stays for minutes. Chosen for the eye, not measured. */
export const TRACE_LIFE: Record<Trace, number> = { rubber: 180, wet: 3.5, snow: 120, slush: 30, ice: 60, gravel: 120, earth: 180 };

const at = (name: (typeof SURFACES)[number]) => SURFACES.indexOf(name);
const [DRY, WET, GRAVEL, GRASS, SLUSH, SNOW, ICE, MUD] = [at("dry"), at("wet"), at("gravel"), at("grass"), at("slush"), at("snow"), at("ice"), at("mud")];

export interface Mark {
  trace: number;
  /** 0: nothing to see. */
  strength: number;
}

/** What one tyre leaves on the ground at this moment. A car that merely rolls, brakes or turns on a dry road leaves nothing. */
export function markOf(wheel: Readonly<WheelState>, stillLoad: number, speed: number, out: Mark): Mark {
  const { shares, water } = wheel.road;
  const load = Math.min(1.6, wheel.load / Math.max(1, stillLoad));
  // Rubber comes off only where the tyre slides, beyond the slip at which it grips best.
  const slides = Math.min(1, Math.max(0, wheel.use - 1.15) / 1.2) * Math.min(1, wheel.sliding / 2.5);
  const rolls = Math.min(1, Math.max(speed, wheel.sliding) / 0.8);
  out.trace = 0;
  out.strength = 0;
  const offer = (trace: number, strength: number) => {
    if (strength > out.strength) {
      out.trace = trace;
      out.strength = strength;
    }
  };
  offer(0, slides * (shares[DRY]! + 0.25 * shares[WET]!) * load * 0.8);
  if (water > 0.15) offer(1, rolls * shares[WET]! * Math.min(1, water) * 0.35);
  offer(2, rolls * shares[SNOW]! * (0.6 + 0.4 * slides));
  offer(3, rolls * shares[SLUSH]! * 0.7);
  offer(4, slides * shares[ICE]! * 0.25);
  offer(5, (0.15 * rolls + 0.6 * slides) * shares[GRAVEL]!);
  offer(6, slides * shares[GRASS]! * 0.7 + (0.35 * rolls + 0.6 * slides) * shares[MUD]!);
  if (load < 0.05 || out.strength < 0.04) out.strength = 0;
  else out.strength = Math.min(1, out.strength);
  return out;
}

/** Most marks on the ground at once; the quality profile uses the first part of them. */
export const MOST_MARKS = 2048;
/** Four corners each: two at the start, two at the end. */
export interface MarkRing {
  capacity: number;
  /** Marks written since the start; the next one goes to `written % capacity`. */
  written: number;
  /** x, y, z of each corner. */
  position: Float32Array;
  /** For each corner: strength, trace, time it was made. */
  detail: Float32Array;
}
export const marks: MarkRing = { capacity: MOST_MARKS, written: 0, position: new Float32Array(MOST_MARKS * 12), detail: new Float32Array(MOST_MARKS * 12) };

/** Particles that wait to be drawn: smoke, spray, snow and dust. Written once; the shader moves them. */
export const PUFFS = ["smoke", "spray", "powder", "dust"] as const;
export const MOST_PUFFS = 320;
export interface PuffRing {
  capacity: number;
  written: number;
  position: Float32Array;
  velocity: Float32Array;
  /** Kind, strength, birth. */
  detail: Float32Array;
}
export const puffs: PuffRing = { capacity: MOST_PUFFS, written: 0, position: new Float32Array(MOST_PUFFS * 3), velocity: new Float32Array(MOST_PUFFS * 3), detail: new Float32Array(MOST_PUFFS * 3).fill(-1e3) };

/** The clock that marks and puffs are dated with, seconds; it runs while the city is drawn (TyreEffects). */
export const effectClock = { now: 0 };
export function advanceEffects(seconds: number): void {
  effectClock.now += seconds;
}

export function setEffectCapacity(markCount: number, puffCount: number): void {
  if (marks.capacity === markCount && puffs.capacity === puffCount) return;
  marks.capacity = Math.min(MOST_MARKS, Math.max(1, markCount));
  puffs.capacity = Math.min(MOST_PUFFS, Math.max(0, puffCount));
  clearEffects();
}

export function clearEffects(): void {
  marks.written = 0;
  marks.detail.fill(0);
  puffs.written = 0;
  puffs.detail.fill(-1e3);
  for (const trail of trails) trail.on = false;
}

/** Length of one mark, m, and the turn after which a new one begins earlier. */
const LENGTH = 0.3;
const BEND = 0.12;
/** Lift above the drawn ground, m; the material's polygon offset does the rest. */
const LIFT = 0.012;

interface Trail {
  on: boolean;
  trace: number;
  strength: number;
  x: number;
  z: number;
  heading: number;
  /** Corners at the end of the last mark. */
  left: [number, number, number];
  right: [number, number, number];
}
const trails: Trail[] = ORDER.map(() => ({ on: false, trace: 0, strength: 0, x: 0, z: 0, heading: 0, left: [0, 0, 0], right: [0, 0, 0] }));
const mark: Mark = { trace: 0, strength: 0 };
/** Parts of a puff that each wheel still owes. */
const owed = [0, 0, 0, 0];

function edge(trail: Trail, x: number, z: number, heading: number, half: number, groundAt: (x: number, z: number) => number): void {
  const [sideX, sideZ] = [Math.cos(heading) * half, -Math.sin(heading) * half];
  trail.left[0] = x + sideX;
  trail.left[2] = z + sideZ;
  trail.left[1] = groundAt(trail.left[0], trail.left[2]) + LIFT;
  trail.right[0] = x - sideX;
  trail.right[2] = z - sideZ;
  trail.right[1] = groundAt(trail.right[0], trail.right[2]) + LIFT;
  trail.x = x;
  trail.z = z;
  trail.heading = heading;
}

function write(corner: number, from: readonly number[], strength: number, trace: number): void {
  const p = corner * 3;
  marks.position[p] = from[0]!;
  marks.position[p + 1] = from[1]!;
  marks.position[p + 2] = from[2]!;
  marks.detail[p] = strength;
  marks.detail[p + 1] = trace;
  marks.detail[p + 2] = effectClock.now;
}

/** After each fixed step of the driven car. `groundAt` is the height its wheels stand on. */
export function recordContacts(state: VehicleState, spec: StepSpec, dt: number, groundAt: (x: number, z: number) => number): void {
  const { wheels, slide } = state.chassis;
  const speed = Math.hypot(state.speed, slide);
  const still = (spec.profile.mass * 9.81) / 4;
  for (let i = 0; i < 4; i += 1) {
    const wheel = wheels[i]!;
    const trail = trails[i]!;
    const [x, z] = [wheelX(state, spec, i), wheelZ(state, spec, i)];
    markOf(wheel, still, speed, mark);
    throwUp(i, wheel, x, state.y + wheel.lift, z, state, speed, dt);

    // A wheel that was moved (R, another car) starts a new trail.
    const gone = Math.hypot(x - trail.x, z - trail.z);
    if (mark.strength === 0 || gone > 3) {
      trail.on = false;
      if (mark.strength === 0) {
        trail.x = x;
        trail.z = z;
        continue;
      }
    }
    const half = spec.profile.tyre.width / 2;
    if (!trail.on || trail.trace !== mark.trace) {
      const joined = trail.on;
      trail.on = true;
      trail.trace = mark.trace;
      trail.strength = joined ? mark.strength : 0; // fades in over its first piece
      // Where it points is not known before it has moved: along the wheel until then.
      if (!joined) edge(trail, x, z, speed > 0.5 ? headingOf(state) : state.yaw, half, groundAt);
      continue;
    }
    if (gone < 0.04) continue;
    const heading = Math.atan2(x - trail.x, z - trail.z);
    const turned = Math.abs(Math.atan2(Math.sin(heading - trail.heading), Math.cos(heading - trail.heading)));
    if (gone < LENGTH && !(turned > BEND && gone > 0.1)) continue;
    const slot = marks.written % marks.capacity;
    const corner = slot * 4;
    write(corner, trail.left, trail.strength, mark.trace);
    write(corner + 1, trail.right, trail.strength, mark.trace);
    edge(trail, x, z, heading, half, groundAt);
    trail.strength = mark.strength;
    write(corner + 2, trail.left, trail.strength, mark.trace);
    write(corner + 3, trail.right, trail.strength, mark.trace);
    marks.written += 1;
  }
}

/** Direction in which the car moves over the ground. */
function headingOf(state: VehicleState): number {
  const [fx, fz] = [Math.sin(state.yaw), Math.cos(state.yaw)];
  const { slide } = state.chassis;
  return Math.atan2(fx * state.speed + fz * slide, fz * state.speed - fx * slide);
}

/** Smoke of a tyre that burns, spray of a wet road, powder of snow, dust of a path: puffs per second, and their strength. */
export function puffOf(wheel: Readonly<WheelState>, speed: number, out: { kind: number; rate: number; strength: number }): void {
  const { shares, water } = wheel.road;
  const slides = Math.min(1, Math.max(0, wheel.use - 1.4) / 1.5);
  const heat = slides * Math.min(1, Math.max(0, wheel.sliding - 2.5) / 7) * shares[DRY]!;
  const fast = Math.min(1, Math.max(0, speed - 5) / 22);
  const spray = shares[WET]! * Math.min(1, water / 1.2) * fast + shares[SLUSH]! * fast * 0.8;
  const powder = (shares[SNOW]! + 0.3 * shares[ICE]!) * (fast * 0.6 + slides * Math.min(1, wheel.sliding / 6));
  const dust = shares[GRAVEL]! * (fast * 0.7 + slides * Math.min(1, wheel.sliding / 6));
  out.kind = 0;
  out.strength = heat;
  if (spray > out.strength) [out.kind, out.strength] = [1, spray];
  if (powder > out.strength) [out.kind, out.strength] = [2, powder];
  if (dust > out.strength) [out.kind, out.strength] = [3, dust];
  out.rate = out.strength < 0.05 ? 0 : 8 + 26 * out.strength;
}
const puff = { kind: 0, rate: 0, strength: 0 };

/** Without Math.random: the same drive looks the same twice. */
const scatter = (n: number): number => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};

function throwUp(i: number, wheel: WheelState, x: number, y: number, z: number, state: VehicleState, speed: number, dt: number): void {
  if (puffs.capacity === 0) return;
  puffOf(wheel, speed, puff);
  if (puff.rate === 0) return;
  owed[i]! += puff.rate * dt;
  while (owed[i]! >= 1) {
    owed[i]! -= 1;
    const n = puffs.written;
    const p = (n % puffs.capacity) * 3;
    const [a, b, c] = [scatter(n), scatter(n + 0.37), scatter(n + 0.71)];
    puffs.position[p] = x + a * 0.2;
    puffs.position[p + 1] = y + 0.08;
    puffs.position[p + 2] = z + b * 0.2;
    // It keeps a part of the car's motion, and water flies up behind the wheel.
    const along = state.speed * (puff.kind === 1 ? 0.45 : 0.2);
    puffs.velocity[p] = Math.sin(state.yaw) * along + a * 1.6;
    puffs.velocity[p + 1] = puff.kind === 1 ? 1.2 + speed * 0.05 + c : 0.6 + c * 0.5;
    puffs.velocity[p + 2] = Math.cos(state.yaw) * along + b * 1.6;
    puffs.detail[p] = puff.kind;
    puffs.detail[p + 1] = puff.strength;
    puffs.detail[p + 2] = effectClock.now;
    puffs.written += 1;
  }
}

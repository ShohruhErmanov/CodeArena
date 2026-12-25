import type { Vec3, VehicleSpec } from "../config/vehicles";

/**
 * The driver's state machine and the entry/exit choreography. Pure data and functions: the frame loop
 * (VehicleSystem) owns the clock, these decide what is allowed and where every body part should be.
 *
 *   on-foot ──E near the driver's door──▶ entering ──timeline ends──▶ seated ⇄ (driving, braking, reversing)
 *      ▲                                                                   │ E, nearly stopped, door side clear
 *      └────────────────────────────timeline ends──────── exiting ◀────────┘
 *
 * Door: closed → opening → open → closing → closed, driven by its own commands so the timelines only ask.
 * Camera: third-person → cockpit (only where the car has a cabin) → cinematic → third-person.
 */
export type DriverPhase = "onFoot" | "entering" | "seated" | "exiting";
export type DoorPhase = "closed" | "opening" | "open" | "closing";
export type VehicleCameraMode = "thirdPerson" | "cockpit" | "cinematic";

/** At or below this speed (m/s) the driver may get out. */
export const EXIT_SPEED = 0.6;

export type Refusal = "occupied" | "busy" | "moving" | "blocked" | "airborne" | "notOwner" | "unconfirmed";

export interface DriverMachine {
  phase: DriverPhase;
  vehicleId: string | null;
  /** Seconds into the current timeline. */
  time: number;
}

export function createDriverMachine(): DriverMachine {
  return { phase: "onFoot", vehicleId: null, time: 0 };
}

/** Tries to start getting into a car; returns why not, or null when the entry began. */
export function beginEnter(m: DriverMachine, vehicleId: string, opts: { occupied: boolean; grounded: boolean; clear?: boolean }): Refusal | null {
  if (m.phase !== "onFoot") return "busy";
  if (opts.occupied) return "occupied";
  if (!opts.grounded) return "airborne";
  if (opts.clear === false) return "blocked";
  m.phase = "entering";
  m.vehicleId = vehicleId;
  m.time = 0;
  return null;
}

/** Tries to start getting out; returns why not, or null when the exit began. */
export function beginExit(m: DriverMachine, opts: { speed: number; clear: boolean }): Refusal | null {
  if (m.phase !== "seated") return "busy";
  if (Math.abs(opts.speed) > EXIT_SPEED) return "moving";
  if (!opts.clear) return "blocked";
  m.phase = "exiting";
  m.time = 0;
  return null;
}

/** Advances a timeline phase; moves on when it has played out. Returns the phase after the step. */
export function advance(m: DriverMachine, dt: number, duration: number): DriverPhase {
  if (m.phase !== "entering" && m.phase !== "exiting") return m.phase;
  m.time += dt;
  if (m.time < duration) return m.phase;
  m.time = 0;
  if (m.phase === "entering") {
    m.phase = "seated";
  } else {
    m.phase = "onFoot";
    m.vehicleId = null;
  }
  return m.phase;
}

export function nextCameraMode(mode: VehicleCameraMode, cockpit: boolean): VehicleCameraMode {
  if (mode === "thirdPerson") return cockpit ? "cockpit" : "cinematic";
  if (mode === "cockpit") return "cinematic";
  return "thirdPerson";
}

// ── Door ───────────────────────────────────────────────────────────────────────────────────────────

export interface DoorState {
  phase: DoorPhase;
  /** 0 closed … 1 fully open. */
  amount: number;
}

export function createDoor(): DoorState {
  return { phase: "closed", amount: 0 };
}

export function commandDoor(door: DoorState, open: boolean): void {
  if (open && (door.phase === "closed" || door.phase === "closing")) door.phase = "opening";
  if (!open && (door.phase === "open" || door.phase === "opening")) door.phase = "closing";
}

export function stepDoor(door: DoorState, dt: number, openTime: number, closeTime: number): void {
  if (door.phase === "opening") {
    door.amount = Math.min(1, door.amount + dt / openTime);
    if (door.amount >= 1) door.phase = "open";
  } else if (door.phase === "closing") {
    door.amount = Math.max(0, door.amount - dt / closeTime);
    if (door.amount <= 0) door.phase = "closed";
  }
}

/** Door opening share; the choreography already eases it. */
export function doorEase(door: DoorState): number {
  return door.amount;
}

// ── Choreography ───────────────────────────────────────────────────────────────────────────────────

/**
 * Everything the body and the door do at one moment of getting in or out (car frame). The door is part of the
 * choreography: it moves because a hand moves it (the hand follows the handle on the moving door), and it only
 * swings the last stretch on its own when the hand lets go, as a real door does.
 */
export interface DriverPose {
  /** Avatar root (between the feet) and its heading in the car (0 faces the car's front). */
  root: [number, number, number];
  yaw: number;
  /** 0 standing … 1 seated: blends the leg and torso posture. */
  sit: number;
  /** 0 foot outside on the ground … 1 foot on its pedal. */
  legLeft: number;
  legRight: number;
  /** Both hands on the steering wheel. */
  hands: number;
  /** Door: 0 closed … 1 open. */
  door: number;
  /** Hands on the door: left pulls the outer handle, right pushes the window frame shut, left on the inner grip. */
  outerLeft: number;
  pushRight: number;
  innerLeft: number;
  /** Left hand on top of the open door and right hand on the steering wheel, steadying the body on its way in or out. */
  brace: number;
  support: number;
  /** Where the eyes go, radians from straight ahead of the body: left positive, down positive. */
  gazeYaw: number;
  gazePitch: number;
  /** Ducking under the roof line, and leaning out toward the door to reach it. */
  duck: number;
  lean: number;
}

type Channels = Omit<DriverPose, "root">;

interface Key extends Channels {
  t: number;
  root: Vec3;
}

export interface Timeline {
  keys: readonly Key[];
  duration: number;
  /** From when to when the driver is not drawn: a car whose door does not open cannot be climbed into. */
  hidden?: readonly [from: number, to: number];
}

/** Hips bone position above the avatar root when standing (measured on the player character's rig). */
export const HIPS_ABOVE_ROOT = 1.019;

/** Root positions that matter, derived from the car's measured seat and door. */
export function anchors(spec: VehicleSpec) {
  const seated: Vec3 = [spec.hip[0] - 0.01, spec.hip[1] - HIPS_ABOVE_ROOT, spec.hip[2] + 0.014];
  // Shifting in the seat: a little up and forward before settling back.
  const risen: Vec3 = [seated[0], seated[1] + 0.03, seated[2] + 0.04];
  // Behind the door's rear edge, outside its swing: the door never passes through the person.
  const outside: Vec3 = spec.doorside;
  // A step closer to the opening, still outside the swing, to reach the handle of the open door when closing it.
  const reach: Vec3 = [outside[0] + 0.2, 0, outside[2] + 0.12];
  // Close to the closed door's handle to pull it; stepped back from before the door swings past.
  const pull: Vec3 = [spec.door.pivot[0] + 0.38, 0, spec.doorside[2] + 0.16];
  // In the opening, between the open door and the body.
  const sill: Vec3 = [spec.door.pivot[0] + 0.12, 0, spec.hip[2] - 0.12];
  const half: Vec3 = [(seated[0] + sill[0]) / 2 + 0.08, (seated[1] + sill[1]) / 2 + 0.1, spec.hip[2] - 0.04];
  return { seated, risen, outside, reach, pull, sill, half };
}

const FACE_CAR = -Math.PI / 2; // facing the car's side (toward -X of the car)
const ZERO: Channels = { yaw: 0, sit: 0, legLeft: 0, legRight: 0, hands: 0, door: 0, outerLeft: 0, pushRight: 0, innerLeft: 0, brace: 0, support: 0, gazeYaw: 0, gazePitch: 0, duck: 0, lean: 0 };
const key = (t: number, root: Vec3, c: Partial<Channels>): Key => ({ ...ZERO, ...c, t, root });

/**
 * Getting in: left hand pulls the door open by its outer handle, lets go and steps back before it swings past;
 * step into the opening with the left hand on the door and the right one on the steering wheel, right leg in, sit
 * down ducking under the roof, left leg in, shift back into the seat; look round to the door, reach out to its pull
 * grip and pull it shut; both hands to the wheel, eyes to the road.
 */
export function enterTimeline(spec: VehicleSpec): Timeline {
  const { seated, risen, outside, pull, sill, half } = anchors(spec);
  const stand = { yaw: FACE_CAR };
  if (spec.sealed) {
    const inside = { ...stand, yaw: 0, sit: 1, legLeft: 1, legRight: 1, hands: 1 };
    return { keys: [key(0, outside, stand), key(0.45, pull, { ...stand, outerLeft: 1 }), key(0.7, pull, { ...stand, outerLeft: 1 }), key(0.71, seated, inside), key(0.9, seated, inside)], duration: 0.9, hidden: [0.7, Infinity] };
  }
  const seat = { sit: 1, legLeft: 1, legRight: 1 };
  const keys: Key[] = [
    key(0, outside, { ...stand, gazePitch: 0.2 }),
    key(0.4, pull, { ...stand, outerLeft: 1, gazePitch: 0.35 }),
    key(0.8, pull, { ...stand, outerLeft: 1, door: 0.2, gazePitch: 0.3 }),
    key(0.95, outside, { ...stand, door: 0.3, gazePitch: 0.2 }),
    key(1.3, outside, { ...stand, door: 0.85, gazePitch: 0.25 }),
    key(1.5, outside, { yaw: FACE_CAR + 0.6, door: 1, brace: 0.5, gazeYaw: -0.3, gazePitch: 0.35 }),
    key(2.0, sill, { yaw: -0.45, sit: 0.05, legRight: 0.15, duck: 0.3, door: 1, brace: 1, support: 0.6, gazeYaw: -0.3, gazePitch: 0.35 }),
    key(2.6, half, { yaw: -0.25, sit: 0.55, legRight: 1, duck: 1, door: 1, brace: 0.9, support: 1, gazePitch: 0.2 }),
    key(3.15, seated, { yaw: -0.05, sit: 1, legLeft: 0.55, legRight: 1, duck: 0.5, door: 1, brace: 0.3, support: 1, gazeYaw: 0.35, gazePitch: 0.3 }),
    // Both feet in: lift off the cushion a little and settle back into it, looking ahead.
    key(3.45, risen, { ...seat, door: 1, support: 1, duck: 0.1, gazePitch: 0.05 }),
    key(3.7, seated, { ...seat, door: 1, support: 0.9 }),
    // Look round, lean out and reach for the open door first; it moves only once the hand is on it.
    key(4.05, seated, { ...seat, door: 1, innerLeft: 0.75, lean: 1, support: 0.6, gazeYaw: 0.7, gazePitch: 0.15 }),
    key(4.4, seated, { ...seat, door: 0.55, innerLeft: 1, lean: 0.8, support: 0.6, gazeYaw: 0.6, gazePitch: 0.15 }),
    key(4.8, seated, { ...seat, door: 0.2, innerLeft: 1, lean: 0.35, support: 0.8, gazeYaw: 0.35, gazePitch: 0.1 }),
    key(4.92, seated, { ...seat, door: 0, support: 0.9, gazeYaw: 0.2 }),
    key(5.4, seated, { ...seat, hands: 1 }),
  ];
  return { keys, duration: 5.4 };
}

/**
 * Getting out: a look at the mirror, the left hand pushes the door open from inside and lets it swing; left leg out,
 * stand up through the opening with one hand on the door and one on the steering wheel, walk round the end of the open door to its outer side, put the right hand on the window frame and walk
 * the door shut along its arc, letting it go for the last stretch.
 */
export function exitTimeline(spec: VehicleSpec): Timeline {
  const { seated, outside, sill, half } = anchors(spec);
  const seat = { sit: 1, legLeft: 1, legRight: 1 };
  if (spec.sealed) return { keys: [key(0, seated, { ...seat, hands: 1 }), key(0.2, seated, { ...seat, hands: 1 }), key(0.21, outside, { yaw: 0 }), key(0.45, outside, { yaw: 0 })], duration: 0.45, hidden: [0, 0.22] };
  const open = -spec.door.openAngle; // radians
  const pivot = spec.door.pivot;
  // Round the door's end with room to spare, then along an arc just outside the moving door.
  const ARC = Math.hypot(spec.door.pushPoint[0], spec.door.pushPoint[2]) + 0.3;
  const arc = (angle: number): Vec3 => [pivot[0] + ARC * Math.sin(angle), 0, pivot[2] - ARC * Math.cos(angle)];
  const facing = (root: Vec3, doorAmount: number) => {
    // Face the push point on the door at this opening.
    const a = open * doorAmount;
    const p = spec.door.pushPoint;
    const px = pivot[0] + p[0] * Math.cos(a) + p[2] * Math.sin(a);
    const pz = pivot[2] - p[0] * Math.sin(a) + p[2] * Math.cos(a);
    return Math.atan2(px - root[0], pz - root[2]);
  };
  const behind = arc(open * 0.55); // past the door's end, inside its arc no longer
  const keys: Key[] = [
    key(0, seated, { ...seat, hands: 1 }),
    key(0.35, seated, { ...seat, innerLeft: 1, lean: 0.3, support: 1, gazeYaw: 0.75, gazePitch: 0.05 }),
    key(0.85, seated, { ...seat, innerLeft: 1, lean: 0.6, door: 0.55, support: 0.8, gazeYaw: 0.7, gazePitch: 0.1 }),
    key(1.05, seated, { ...seat, lean: 0.2, door: 0.9, support: 1, gazeYaw: 0.6, gazePitch: 0.2 }),
    key(1.3, seated, { yaw: -0.2, sit: 1, legLeft: 0.6, legRight: 1, duck: 0.3, door: 1, support: 1, brace: 0.4, gazeYaw: 0.6, gazePitch: 0.4 }),
    key(1.8, seated, { yaw: -0.35, sit: 1, legRight: 1, duck: 0.6, door: 1, support: 1, brace: 0.9, gazeYaw: 0.5, gazePitch: 0.4 }),
    key(2.4, half, { yaw: -0.4, sit: 0.5, legRight: 0.6, duck: 1, door: 1, support: 0.7, brace: 1, gazeYaw: 0.4, gazePitch: 0.2 }),
    key(2.95, sill, { yaw: -0.5, duck: 0.2, door: 1, brace: 0.8, gazeYaw: 0.4 }),
    key(3.45, behind, { yaw: 0.6, door: 1 }),
  ];
  // Round the end of the door to its outer side, reach the frame, then walk it shut.
  const start = arc(open + 0.12);
  keys.push(key(3.95, start, { yaw: facing(start, 1), door: 1, pushRight: 0.6 }));
  keys.push(key(4.2, start, { yaw: facing(start, 1), door: 1, pushRight: 1 }));
  let t = 4.2;
  for (const amount of [0.8, 0.6, 0.4, 0.25]) {
    t += 0.2;
    const root = arc(open * amount + 0.12);
    keys.push(key(t, root, { yaw: facing(root, amount), door: amount, pushRight: 1 }));
  }
  const last = keys.at(-1)!;
  keys.push(key(t + 0.12, last.root, { yaw: last.yaw, door: 0 }));
  keys.push(key(t + 0.6, outside, { yaw: 0 }));
  return { keys, duration: t + 0.6 };
}

const smooth = (u: number) => u * u * (3 - 2 * u);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const CHANNELS = Object.keys(ZERO) as Array<keyof Channels>;

/** The pose at time t (clamped to the timeline), eased between keys. Writes into `out` (no allocation per frame). */
export function sampleTimeline(timeline: Timeline, t: number, out: DriverPose): DriverPose {
  const keys = timeline.keys;
  const time = Math.max(0, Math.min(timeline.duration, t));
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1]!.t <= time) i += 1;
  const a = keys[i]!;
  const b = keys[i + 1] ?? a;
  const span = b.t - a.t;
  const u = span > 0 ? smooth(Math.max(0, Math.min(1, (time - a.t) / span))) : 1;
  out.root[0] = mix(a.root[0], b.root[0], u);
  out.root[1] = mix(a.root[1], b.root[1], u);
  out.root[2] = mix(a.root[2], b.root[2], u);
  for (const c of CHANNELS) out[c] = mix(a[c], b[c], u);
  return out;
}

export function createDriverPose(): DriverPose {
  return { root: [0, 0, 0], ...ZERO };
}

/** Drives the door from the choreography and keeps its phase truthful for anything that reads it. */
export function followDoor(door: DoorState, amount: number): void {
  const next = Math.max(0, Math.min(1, amount));
  if (next > door.amount + 1e-6) door.phase = next >= 1 ? "open" : "opening";
  else if (next < door.amount - 1e-6) door.phase = next <= 0 ? "closed" : "closing";
  else door.phase = next <= 0 ? "closed" : next >= 1 ? "open" : door.phase;
  door.amount = next;
}

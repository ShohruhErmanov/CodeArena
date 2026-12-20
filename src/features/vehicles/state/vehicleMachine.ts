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

export type Refusal = "occupied" | "busy" | "moving" | "blocked" | "airborne";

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
export function beginEnter(m: DriverMachine, vehicleId: string, opts: { occupied: boolean; grounded: boolean }): Refusal | null {
  if (m.phase !== "onFoot") return "busy";
  if (opts.occupied) return "occupied";
  if (!opts.grounded) return "airborne";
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

/** Door angle with ease-out on opening (a push that slows) and ease-in on closing (a swing that lands). */
export function doorEase(door: DoorState): number {
  const a = door.amount;
  return door.phase === "closing" ? a * a * (3 - 2 * a) : 1 - (1 - a) * (1 - a);
}

// ── Choreography ───────────────────────────────────────────────────────────────────────────────────

/** Everything the body does at one moment of getting in or out (car frame). */
export interface DriverPose {
  /** Avatar root (between the feet) and its heading in the car (0 faces the car's front). */
  root: [number, number, number];
  yaw: number;
  /** 0 standing … 1 seated: blends the leg and torso posture. */
  sit: number;
  /** 0 foot outside on the ground … 1 foot on its pedal. */
  legLeft: number;
  legRight: number;
  /** Right hand to the door handle, both hands to the steering wheel. */
  reach: number;
  hands: number;
  /** Ducking under the roof line: head and chest bend. */
  duck: number;
}

interface Key {
  t: number;
  root: Vec3;
  yaw: number;
  sit: number;
  legLeft: number;
  legRight: number;
  reach: number;
  hands: number;
  duck: number;
}

export interface Timeline {
  keys: readonly Key[];
  duration: number;
  /** When to command the door: [seconds, open]. */
  door: ReadonlyArray<readonly [number, boolean]>;
}

/** Hips bone position above the avatar root when standing (measured on developer-avatar-v3). */
export const HIPS_ABOVE_ROOT = 0.925;

/** Root positions that matter, derived from the car's measured seat and door. */
export function anchors(spec: VehicleSpec) {
  const seated: Vec3 = [spec.hip[0] - 0.01, spec.hip[1] - HIPS_ABOVE_ROOT, spec.hip[2] + 0.014];
  const outside: Vec3 = spec.doorside;
  const sill: Vec3 = [spec.door.pivot[0] + 0.12, 0, spec.hip[2] - 0.08];
  const half: Vec3 = [(seated[0] + sill[0]) / 2 + 0.08, (seated[1] + sill[1]) / 2 + 0.1, spec.hip[2] - 0.02];
  return { seated, outside, sill, half };
}

const FACE_CAR = -Math.PI / 2; // facing the car's side (toward -X of the car)

export function enterTimeline(spec: VehicleSpec): Timeline {
  const { seated, outside, sill, half } = anchors(spec);
  const back: Vec3 = [outside[0] + 0.14, 0, outside[2]];
  const keys: Key[] = [
    { t: 0, root: outside, yaw: FACE_CAR, sit: 0, legLeft: 0, legRight: 0, reach: 0, hands: 0, duck: 0 },
    { t: 0.4, root: outside, yaw: FACE_CAR, sit: 0, legLeft: 0, legRight: 0, reach: 1, hands: 0, duck: 0 },
    { t: 1.1, root: back, yaw: FACE_CAR + 0.25, sit: 0, legLeft: 0, legRight: 0, reach: 0.3, hands: 0, duck: 0 },
    { t: 1.55, root: sill, yaw: -0.45, sit: 0.05, legLeft: 0, legRight: 0.15, reach: 0, hands: 0, duck: 0.3 },
    { t: 2.15, root: half, yaw: -0.25, sit: 0.55, legLeft: 0, legRight: 1, reach: 0, hands: 0, duck: 1 },
    { t: 2.75, root: seated, yaw: -0.05, sit: 1, legLeft: 0.55, legRight: 1, reach: 0, hands: 0.2, duck: 0.5 },
    { t: 3.15, root: seated, yaw: 0, sit: 1, legLeft: 1, legRight: 1, reach: 0, hands: 1, duck: 0 },
    { t: 3.5, root: seated, yaw: 0, sit: 1, legLeft: 1, legRight: 1, reach: 0, hands: 1, duck: 0 },
  ];
  return { keys, duration: 3.5, door: [[0.3, true], [3.0, false]] };
}

export function exitTimeline(spec: VehicleSpec): Timeline {
  const { seated, outside, sill, half } = anchors(spec);
  const keys: Key[] = [
    { t: 0, root: seated, yaw: 0, sit: 1, legLeft: 1, legRight: 1, reach: 0, hands: 1, duck: 0 },
    { t: 0.5, root: seated, yaw: -0.2, sit: 1, legLeft: 0.6, legRight: 1, reach: 0, hands: 0, duck: 0.3 },
    { t: 1.0, root: seated, yaw: -0.35, sit: 1, legLeft: 0, legRight: 1, reach: 0, hands: 0, duck: 0.6 },
    { t: 1.6, root: half, yaw: -0.4, sit: 0.5, legLeft: 0, legRight: 0.6, reach: 0, hands: 0, duck: 1 },
    { t: 2.15, root: sill, yaw: -0.5, sit: 0, legLeft: 0, legRight: 0, reach: 0, hands: 0, duck: 0.2 },
    { t: 2.6, root: outside, yaw: 0, sit: 0, legLeft: 0, legRight: 0, reach: 0, hands: 0, duck: 0 },
  ];
  return { keys, duration: 2.6, door: [[0, true], [2.35, false]] };
}

const smooth = (u: number) => u * u * (3 - 2 * u);
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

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
  out.yaw = mix(a.yaw, b.yaw, u);
  out.sit = mix(a.sit, b.sit, u);
  out.legLeft = mix(a.legLeft, b.legLeft, u);
  out.legRight = mix(a.legRight, b.legRight, u);
  out.reach = mix(a.reach, b.reach, u);
  out.hands = mix(a.hands, b.hands, u);
  out.duck = mix(a.duck, b.duck, u);
  return out;
}

export function createDriverPose(): DriverPose {
  return { root: [0, 0, 0], yaw: 0, sit: 0, legLeft: 0, legRight: 0, reach: 0, hands: 0, duck: 0 };
}

/** Door commands that fall in (from, to]: the frame loop calls this with the previous and current time. */
export function doorCommandsBetween(timeline: Timeline, from: number, to: number): boolean[] {
  return timeline.door.filter(([t]) => (from < t || (from === 0 && t === 0)) && t <= to).map(([, open]) => open);
}

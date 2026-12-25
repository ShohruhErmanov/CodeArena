import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { CylinderCollider } from "@/features/character/physics/collision";
import { EXTERNAL_PLACEMENTS } from "@/features/world/config/externalPlacements";
import { VEHICLES, type Vec3, type VehicleSpec } from "./config/vehicles";
import { createEngine, type EngineState } from "./physics/engine";
import { createVehicleState, footprint, type VehicleState } from "./physics/vehiclePhysics";
<<<<<<< HEAD
import { districtAt } from "@/features/world/config/districts";
import { useVehicleStore } from "./store";
import { createDoor, createDriverMachine, createDriverPose, type DoorState, type DriverMachine, type DriverPose, type Refusal } from "./state/vehicleMachine";
=======
import { createLevels, createLights, type LampLevels, type LightState } from "./state/lights";
import { createDoor, createDriverMachine, createDriverPose, type DoorState, type DriverMachine, type DriverPose } from "./state/vehicleMachine";
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5

/**
 * Per-frame vehicle values, kept at module level (like the character runtime) so a quality change that
 * replaces the canvas neither respawns the cars nor throws the driver out. React never holds these.
 */
/** What is drawn: the simulated pose, interpolated between the last two fixed steps (no stutter at any frame rate). */
export interface VehicleView {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  heave: number;
  incline: number;
  bank: number;
  spin: number;
  steer: number;
}

export interface VehicleRuntime {
  id: string;
  spec: VehicleSpec;
  state: VehicleState;
  /** Pose before the last fixed step, and the interpolated pose to draw. */
  prev: VehicleView;
  view: VehicleView;
  door: DoorState;
  /** Switches and present brightness of the lamps; what the engine is doing. */
  lights: LightState;
  lamps: LampLevels;
  engine: EngineState;
  /** Held down by the driver this frame. */
  horn: boolean;
  /** Where it was parked at load, and the last pose that touched nothing (for R: reset). */
  parked: { x: number; z: number; yaw: number; y: number };
  lastSafe: { x: number; z: number; yaw: number };
  /** Footprint colliders in the shared collision world; moved in place as the car moves. */
  colliders: CylinderCollider[];
  /** Asked at the driver's door before getting in; a car without it is free for everybody. */
  authorize?: () => Promise<Refusal | null>;
}

let runtimes: VehicleRuntime[] | null = null;

/** The driver (the player) and the pose of their body while getting in, sitting and getting out. */
export const driver: { machine: DriverMachine; pose: DriverPose; request: string | null } = {
  machine: createDriverMachine(),
  pose: createDriverPose(),
  request: null,
};

/** E pressed at a driver's door (from the on-foot controller); the vehicle loop picks it up next frame. */
export function requestVehicleEntry(id: string): void {
  const car = getVehicle(id);
  if (!car?.authorize) {
    driver.request = id;
    return;
  }
  if (asking) return;
  asking = true;
  void car.authorize().then((refusal) => {
    asking = false;
    if (refusal) useVehicleStore.getState().notify(refusal);
    else if (getVehicle(id) === car) driver.request = id;
  });
}
let asking = false;

<<<<<<< HEAD
/** Of the colliders, above the ground under the car. */
const HEIGHT = 1.45;
/** Rounds of a footprint, and a place no one gets to. */
const ROUNDS = 4;
const NOWHERE = 1e6;

=======
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
export const colliderPrefix = (id: string) => `vehicle-${id}-`;

export function getVehicleRuntimes(): VehicleRuntime[] {
  if (runtimes) return runtimes;
  runtimes = [];
  for (const spec of VEHICLES) {
    const placement = EXTERNAL_PLACEMENTS.find((p) => p.asset === spec.assetId);
    if (!placement) continue;
    const yaw = placement.yaw ?? 0;
    const y = placement.y ?? 0;
<<<<<<< HEAD
    runtimes.push(createRuntime(spec.code, spec, { x: placement.x, z: placement.z, yaw, y }, roundsOf(spec.code)));
=======
    const { radius, offsets } = footprint(spec);
    const state = createVehicleState(placement.x, placement.z, yaw, y);
    const runtime: VehicleRuntime = {
      id: spec.code,
      spec,
      state,
      prev: snapshot(state, blankView()),
      view: snapshot(state, blankView()),
      door: createDoor(),
      lights: createLights(),
      lamps: createLevels(),
      engine: createEngine(),
      horn: false,
      parked: { x: placement.x, z: placement.z, yaw, y },
      lastSafe: { x: placement.x, z: placement.z, yaw },
      colliders: offsets.map((_, i) => ({
        kind: "cylinder" as const,
        id: `${colliderPrefix(spec.code)}${i}`,
        x: placement.x,
        z: placement.z,
        radius,
        height: spec.height,
        seeThrough: true,
        moves: true,
      })),
    };
    syncColliders(runtime);
    runtimes.push(runtime);
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  }
  return runtimes;
}

function roundsOf(id: string): CylinderCollider[] {
  return Array.from({ length: ROUNDS }, (_, i) => ({ kind: "cylinder", id: `${colliderPrefix(id)}${i}`, x: NOWHERE, z: NOWHERE, radius: 0.1, height: HEIGHT, seeThrough: true, moves: true }));
}

function createRuntime(id: string, spec: VehicleSpec, { x, z, yaw, y }: VehicleRuntime["parked"], colliders: CylinderCollider[]): VehicleRuntime {
  const state = createVehicleState(x, z, yaw, y);
  const { radius } = footprint(spec);
  for (const c of colliders) c.radius = radius;
  const runtime: VehicleRuntime = {
    id, spec, state,
    prev: snapshot(state, blankView()),
    view: snapshot(state, blankView()),
    door: createDoor(),
    parked: { x, z, yaw, y },
    lastSafe: { x, z, yaw },
    colliders,
  };
  syncColliders(runtime);
  return runtime;
}

// ── The player's own car ─────────────────────────────────────────────────────────────────────────

/** There is at most one of it, so the rounds that make it solid are always in the world; unused they are far outside. */
export const OWNED_ID = "owned";
const ownedRounds = roundsOf(OWNED_ID);

/** Puts the player's car into the world in place of the one that was there, or takes it away. */
export function setOwnedCar(car: { spec: VehicleSpec; place: VehicleRuntime["parked"]; authorize: NonNullable<VehicleRuntime["authorize"]> } | null): VehicleRuntime | null {
  const all = getVehicleRuntimes();
  const before = all.findIndex((v) => v.id === OWNED_ID);
  if (before >= 0) all.splice(before, 1);
  for (const c of ownedRounds) c.x = c.z = NOWHERE;
  const runtime = car ? createRuntime(OWNED_ID, car.spec, car.place, ownedRounds) : null;
  if (runtime && car) {
    runtime.authorize = car.authorize;
    all.push(runtime);
  }
  const store = useVehicleStore.getState();
  store.setDistrict(OWNED_ID, runtime ? districtAt(runtime.state.x, runtime.state.z) : null);
  store.set({ fleet: store.fleet + 1 });
  return runtime;
}

function blankView(): VehicleView {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, incline: 0, bank: 0, spin: 0, steer: 0 };
}

export function snapshot(state: VehicleView, out: VehicleView): VehicleView {
  out.x = state.x;
  out.y = state.y;
  out.z = state.z;
  out.yaw = state.yaw;
  out.pitch = state.pitch;
  out.roll = state.roll;
  out.heave = state.heave;
  out.incline = state.incline;
  out.bank = state.bank;
  out.spin = state.spin;
  out.steer = state.steer;
  return out;
}

function lerpAngle(a: number, b: number, u: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * u;
}

/** view = prev + (state − prev) · alpha, alpha being how far the clock is into the next fixed step. */
export function interpolateView(v: VehicleRuntime, alpha: number): void {
  const a = Math.max(0, Math.min(1, alpha));
  const p = v.prev;
  const s = v.state;
  const o = v.view;
  o.x = p.x + (s.x - p.x) * a;
  o.y = p.y + (s.y - p.y) * a;
  o.z = p.z + (s.z - p.z) * a;
  o.yaw = lerpAngle(p.yaw, s.yaw, a);
  o.pitch = p.pitch + (s.pitch - p.pitch) * a;
  o.roll = p.roll + (s.roll - p.roll) * a;
  o.heave = p.heave + (s.heave - p.heave) * a;
  o.incline = p.incline + (s.incline - p.incline) * a;
  o.bank = p.bank + (s.bank - p.bank) * a;
  o.spin = lerpAngle(p.spin, s.spin, a);
  o.steer = p.steer + (s.steer - p.steer) * a;
}

export function getVehicle(id: string | null): VehicleRuntime | undefined {
  return id ? getVehicleRuntimes().find((v) => v.id === id) : undefined;
}

/** Collider objects for buildCollisionWorld: the same objects every time, moved by syncColliders. */
export function vehicleColliders(): CylinderCollider[] {
  return [...getVehicleRuntimes().filter((v) => v.id !== OWNED_ID).flatMap((v) => v.colliders), ...ownedRounds];
}

export function syncColliders(v: VehicleRuntime): void {
  const { offsets } = footprint(v.spec);
  const fx = Math.sin(v.state.yaw);
  const fz = Math.cos(v.state.yaw);
  offsets.forEach((o, i) => {
    const c = v.colliders[i]!;
    c.x = v.state.x + fx * o;
    c.z = v.state.z + fz * o;
    c.height = v.state.y + v.spec.height;
  });
}

// ── Transforms (shared by drawing and by the driver's body so both agree within a frame) ─────────

/** Body sway pivots about this point (car frame): roughly the centre of mass. */
export const SWAY_PIVOT: Vec3 = [0, 0.45, 0];

const euler = new Euler();
const quat = new Quaternion();
const pos = new Vector3();
const one = new Vector3(1, 1, 1);
const sway = new Matrix4();
const pivot = new Matrix4();
const unpivot = new Matrix4();

/** Car root: ground position, heading and the slope it stands on. */
export function carRootMatrix(state: VehicleView, out: Matrix4): Matrix4 {
  quat.setFromEuler(euler.set(state.incline, state.yaw, state.bank, "YXZ"));
  return out.compose(pos.set(state.x, state.y, state.z), quat, one);
}

/** Car body: the root moved on its springs, with pitch and roll about the sway pivot (what the seat, door and steering wheel ride on). */
export function carBodyMatrix(state: VehicleView, out: Matrix4): Matrix4 {
  carRootMatrix(state, out);
  pivot.makeTranslation(SWAY_PIVOT[0], SWAY_PIVOT[1] + state.heave, SWAY_PIVOT[2]);
  unpivot.makeTranslation(-SWAY_PIVOT[0], -SWAY_PIVOT[1], -SWAY_PIVOT[2]);
  sway.makeRotationFromEuler(euler.set(state.pitch, 0, state.roll, "XYZ"));
  return out.multiply(pivot).multiply(sway).multiply(unpivot);
}

/** Puts a car-frame point into the world through a car matrix. */
export function toWorld(matrix: Matrix4, p: Vec3 | readonly number[], out: Vector3): Vector3 {
  return out.set(p[0]!, p[1]!, p[2]!).applyMatrix4(matrix);
}

/** Test helper: forget all cars and the driver. */
export function resetVehicles(): void {
  runtimes = null;
  driver.machine = createDriverMachine();
  driver.pose = createDriverPose();
}

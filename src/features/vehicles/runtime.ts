import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { CylinderCollider } from "@/features/character/physics/collision";
import { EXTERNAL_PLACEMENTS } from "@/features/world/config/externalPlacements";
import { VEHICLES, type Vec3, type VehicleSpec } from "./config/vehicles";
import { createEngine, type EngineState } from "./physics/engine";
import { createVehicleState, footprint, type VehicleState } from "./physics/vehiclePhysics";
import { districtAt } from "@/features/world/config/districts";
import { OWNED_CAR_CODES, type OwnedCarCode } from "@/three/loaders/assetRegistry";
import { isOwnedId, ownedId } from "./ownedId";
import { useVehicleStore } from "./store";
import { createLevels, createLights, type LampLevels, type LightState } from "./state/lights";
import { createDoor, createDriverMachine, createDriverPose, type DoorState, type DriverMachine, type DriverPose, type Refusal } from "./state/vehicleMachine";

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
  steer: number;
  /** Roll angle of every wheel, and its height above the plane of the car (order: chassis). */
  spins: number[];
  lifts: number[];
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
  /** Whose it is: the city's cars are shared by everybody, a player's only its owner may open. Cars on show at a dealer are no vehicles at all. */
  ownership: "city" | "player";
  /** Asks the server at the driver's door; every player's car has it. */
  authorize?: () => Promise<Refusal | null>;
}

let runtimes: VehicleRuntime[] | null = null;

/** The driver (the player) and the pose of their body while getting in, sitting and getting out. */
export const driver: { machine: DriverMachine; pose: DriverPose; request: string | null; approved: string | null } = {
  machine: createDriverMachine(),
  pose: createDriverPose(),
  request: null,
  /** The player's car that the server has just opened for this request: used once by the vehicle loop. */
  approved: null,
};

/** E pressed at a driver's door (from the on-foot controller); the vehicle loop picks it up next frame. */
export function requestVehicleEntry(id: string): void {
  const car = getVehicle(id);
  if (!car) return;
  if (car.ownership === "city") {
    driver.request = id;
    return;
  }
  if (asking || !car.authorize) return;
  asking = true;
  void car.authorize().then((refusal) => {
    asking = false;
    if (refusal) useVehicleStore.getState().notify(refusal);
    else if (getVehicle(id) === car) driver.request = driver.approved = id;
  });
}
let asking = false;

/** Of the colliders, above the ground under the car. */
const HEIGHT = 1.45;
/** Rounds of a footprint, and a place no one gets to. */
const ROUNDS = 4;
const NOWHERE = 1e6;

export const colliderPrefix = (id: string) => `vehicle-${id}-`;

export function getVehicleRuntimes(): VehicleRuntime[] {
  if (runtimes) return runtimes;
  runtimes = [];
  for (const spec of VEHICLES) {
    const placement = EXTERNAL_PLACEMENTS.find((p) => p.asset === spec.assetId);
    if (!placement) continue;
    const yaw = placement.yaw ?? 0;
    const y = placement.y ?? 0;
    runtimes.push(createRuntime(spec.code, spec, { x: placement.x, z: placement.z, yaw, y }, roundsOf(spec.code)));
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
    ownership: isOwnedId(id) ? "player" : "city",
    prev: snapshot(state, blankView()),
    view: snapshot(state, blankView()),
    door: createDoor(),
    lights: createLights(),
    lamps: createLevels(),
    engine: createEngine(),
    horn: false,
    parked: { x, z, yaw, y },
    lastSafe: { x, z, yaw },
    colliders,
  };
  syncColliders(runtime);
  return runtime;
}

// ── The player's own cars ────────────────────────────────────────────────────────────────────────

/** The rounds that make them solid are always in the world, since its list of colliders is fixed; unused they are far outside. */
const ownedRounds = new Map(OWNED_CAR_CODES.map((code) => [code, roundsOf(ownedId(code))]));

/** Puts a car of the player into the world, in place of the same one if it is there already, or takes it away. */
export function setOwnedCar(code: OwnedCarCode, car: { spec: VehicleSpec; place: VehicleRuntime["parked"]; authorize: NonNullable<VehicleRuntime["authorize"]> } | null): VehicleRuntime | null {
  const id = ownedId(code);
  const all = getVehicleRuntimes();
  const before = all.findIndex((v) => v.id === id);
  if (before >= 0) all.splice(before, 1);
  const rounds = ownedRounds.get(code)!;
  for (const c of rounds) c.x = c.z = NOWHERE;
  const runtime = car ? createRuntime(id, car.spec, car.place, rounds) : null;
  if (runtime && car) {
    runtime.authorize = car.authorize;
    all.push(runtime);
  }
  const store = useVehicleStore.getState();
  store.setDistrict(id, runtime ? districtAt(runtime.state.x, runtime.state.z) : null);
  store.set({ fleet: store.fleet + 1 });
  return runtime;
}

/** Puts a parked car somewhere else at once. */
export function moveVehicle(v: VehicleRuntime, { x, y, z, yaw }: VehicleRuntime["parked"]): void {
  Object.assign(v.state, { x, y, z, yaw });
  v.parked = { x, y, z, yaw };
  v.lastSafe = { x, z, yaw };
  snapshot(v.state, v.prev);
  snapshot(v.state, v.view);
  syncColliders(v);
  useVehicleStore.getState().setDistrict(v.id, districtAt(x, z));
}

function blankView(): VehicleView {
  return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, heave: 0, incline: 0, bank: 0, steer: 0, spins: [0, 0, 0, 0], lifts: [0, 0, 0, 0] };
}

export function snapshot(state: VehicleState, out: VehicleView): VehicleView {
  out.x = state.x;
  out.y = state.y;
  out.z = state.z;
  out.yaw = state.yaw;
  out.pitch = state.pitch;
  out.roll = state.roll;
  out.heave = state.heave;
  out.incline = state.incline;
  out.bank = state.bank;
  out.steer = state.steer;
  for (let i = 0; i < 4; i += 1) {
    out.spins[i] = state.chassis.wheels[i]!.spin;
    out.lifts[i] = state.chassis.wheels[i]!.lift;
  }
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
  o.steer = p.steer + (s.steer - p.steer) * a;
  for (let i = 0; i < 4; i += 1) {
    const wheel = s.chassis.wheels[i]!;
    o.spins[i] = lerpAngle(p.spins[i]!, wheel.spin, a);
    o.lifts[i] = p.lifts[i]! + (wheel.lift - p.lifts[i]!) * a;
  }
}

export function getVehicle(id: string | null): VehicleRuntime | undefined {
  return id ? getVehicleRuntimes().find((v) => v.id === id) : undefined;
}

/** Collider objects for buildCollisionWorld: the same objects every time, moved by syncColliders. */
export function vehicleColliders(): CylinderCollider[] {
  return [...getVehicleRuntimes().filter((v) => !isOwnedId(v.id)).flatMap((v) => v.colliders), ...[...ownedRounds.values()].flat()];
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

type Pose = Omit<VehicleView, "spins" | "lifts">;

/** Car root: ground position, heading and the slope it stands on. */
export function carRootMatrix(state: Pose, out: Matrix4): Matrix4 {
  quat.setFromEuler(euler.set(state.incline, state.yaw, state.bank, "YXZ"));
  return out.compose(pos.set(state.x, state.y, state.z), quat, one);
}

/** Car body: the root moved on its springs, with pitch and roll about the sway pivot (what the seat, door and steering wheel ride on). */
export function carBodyMatrix(state: Pose, out: Matrix4): Matrix4 {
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
  for (const c of [...ownedRounds.values()].flat()) c.x = c.z = NOWHERE;
  driver.machine = createDriverMachine();
  driver.pose = createDriverPose();
  driver.request = driver.approved = null;
}

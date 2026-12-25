import { Matrix4, Quaternion, Vector3, type Object3D } from "three";
import { resolveCircle, terrainAt, type CollisionWorld } from "@/features/character/physics/collision";
import { consumeDriving } from "@/features/character/input/inputStore";
import { recordVehiclePose, type CharacterRuntime } from "@/features/character/runtime";
import { districtAt } from "@/features/world/config/districts";
import { areaAt } from "@/features/world/openworld/areas";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { createPoseFrame, type DriverPoseFrame } from "../avatar/driverPose";
import { IDLE_INPUT, stepVehicle, worldFor, type VehicleInput } from "../physics/vehiclePhysics";
import {
  carBodyMatrix,
  carRootMatrix,
  colliderPrefix,
  driver,
  getVehicle,
  getVehicleRuntimes,
  interpolateView,
  snapshot,
  syncColliders,
  toWorld,
  type VehicleRuntime,
} from "../runtime";
import {
  advance,
  anchors,
  beginEnter,
  beginExit,
  enterTimeline,
  exitTimeline,
  followDoor,
  nextCameraMode,
  sampleTimeline,
  type Timeline,
} from "../state/vehicleMachine";
import { useVehicleStore } from "../store";

/** Fixed simulation step, the same rate as the character controller. */
const STEP = 1 / 60;
const MAX_FRAME = 0.1;
/** How close to the spot beside the driver's door the prompt appears (m). */
const PROMPT_RADIUS = 1.6;
const WALK_SPEED = 1.5;
const CHARACTER_RADIUS = 0.35;

const bodyMatrix = new Matrix4();
const rootMatrix = new Matrix4();
const local = new Matrix4();
const world = new Matrix4();
const v = new Vector3();
const w = new Vector3();
const forward = new Vector3();
const up = new Vector3(0, 1, 0);
const quat = new Quaternion();
const scale = new Vector3();
const offset = new Vector3();

function carLocal(v: VehicleRuntime, x: number, z: number): { x: number; z: number } {
  const dx = x - v.state.x;
  const dz = z - v.state.z;
  const c = Math.cos(v.state.yaw);
  const s = Math.sin(v.state.yaw);
  // Inverse of the heading rotation: world → car frame.
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}

/** The driver's-door spot in the world, at ground level. */
function doorsideWorld(v: VehicleRuntime, out: Vector3): Vector3 {
  carRootMatrix(v.state, rootMatrix);
  return toWorld(rootMatrix, v.spec.doorside, out);
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

/** Frame-loop state that is not per car (kept by the VehicleSystem component in a ref). */
export interface VehicleLoop {
  accumulator: number;
  /** Walking to the door spot before the entry choreography starts. */
  approaching: boolean;
  timeline: Timeline | null;
  frame: DriverPoseFrame;
  hudTimer: number;
  safeTimer: number;
  input: VehicleInput;
}

export function createVehicleLoop(): VehicleLoop {
  return { accumulator: 0, approaching: false, timeline: null, frame: createPoseFrame(), hudTimer: 0, safeTimer: 0, input: { ...IDLE_INPUT } };
}

/** After a canvas remount: show the right UI and resume a choreography in progress. */
export function restoreVehicleLoop(loop: VehicleLoop): void {
  const m = driver.machine;
  const v = getVehicle(m.vehicleId);
  useVehicleStore.getState().set({ phase: m.phase, vehicleId: m.vehicleId, vehicleName: v?.spec.name ?? null, cockpit: v?.spec.cockpit ?? false });
  // Each car streams with the district it stands in (parked or left somewhere after a drive).
  for (const car of getVehicleRuntimes()) useVehicleStore.getState().setDistrict(car.id, districtAt(car.state.x, car.state.z));
  if (m.phase === "entering" && v) loop.timeline = enterTimeline(v.spec);
  if (m.phase === "exiting" && v) loop.timeline = exitTimeline(v.spec);
}

/**
 * One frame of the vehicle game loop (explore mode, before the character and camera):
 * - on foot: finds the driver's door the player stands at and starts getting in on request,
 * - getting in: walks the player to the door, then plays the entry choreography with the door,
 * - seated: reads the driving input, steps the car at 60 Hz, handles C (camera), R (reset) and E (get out),
 * - getting out: plays the exit choreography and hands the body back to the character controller.
 * The player's scene node and the avatar's procedural pose are set here while in or around a car.
 */
export function runVehicleFrame(loop: VehicleLoop, runtime: CharacterRuntime, collisionWorld: CollisionWorld, node: Object3D | null, delta: number): void {
  const dt = Math.min(delta, MAX_FRAME);
  const m = driver.machine;
  const c = runtime.character;
  const cars = getVehicleRuntimes();
  const store = useVehicleStore.getState();
  if (node) node.visible = true;

  // ── On foot: prompt and entry request ──────────────────────────────────────────────────────
  if (m.phase === "onFoot") {
    let nearest: VehicleRuntime | null = null;
    let best = PROMPT_RADIUS;
    for (const car of cars) {
      doorsideWorld(car, v);
      const d = Math.hypot(v.x - c.x, v.z - c.z);
      const side = carLocal(car, c.x, c.z);
      // The driver's side only: from the passenger side or the ends there is no prompt.
      if (d < best && side.x > car.spec.width / 2 - 0.15) {
        best = d;
        nearest = car;
      }
    }
    store.set({ nearby: nearest ? { id: nearest.id, name: nearest.spec.name } : null });
    if (driver.request) {
      const car = getVehicle(driver.request);
      driver.request = null;
      if (car && nearest?.id === car.id) {
        const refusal = beginEnter(m, car.id, { occupied: false, grounded: c.grounded });
        if (refusal) store.notify(refusal);
        else {
          loop.approaching = true;
          loop.timeline = enterTimeline(car.spec);
          store.set({ phase: "entering", nearby: null, vehicleId: car.id, vehicleName: car.spec.name, cockpit: car.spec.cockpit, camera: "thirdPerson" });
        }
      }
    }
    if (m.phase === "onFoot") {
      recordVehiclePose(runtime, null);
      return;
    }
  }
  driver.request = null;

  const car = getVehicle(m.vehicleId);
      if (!car) {
    m.phase = "onFoot";
    m.vehicleId = null;
    store.set({ phase: "onFoot", vehicleId: null, vehicleName: null });
    recordVehiclePose(runtime, null);
    return;
  }
  const { spec, state } = car;

  // Presses made while getting in or out are dropped: E mashed during the entry must not throw the driver
  // straight out again, nor C or R act on a car that is not being driven yet.
  if (m.phase === "entering" || m.phase === "exiting") consumeDriving();

  // ── Getting in: first walk to the door spot like a person would ──────────────────────────
  if (m.phase === "entering" && loop.approaching) {
    doorsideWorld(car, v);
    const dx = v.x - c.x;
    const dz = v.z - c.z;
    const d = Math.hypot(dx, dz);
    const stepLen = WALK_SPEED * dt;
    if (d > 0.04) {
      const k = Math.min(1, stepLen / d);
      c.x += dx * k;
      c.z += dz * k;
      c.vx = (dx / d) * WALK_SPEED;
      c.vz = (dz / d) * WALK_SPEED;
      const targetYaw = Math.atan2(dx, dz);
      c.yaw = lerpAngle(c.yaw, targetYaw, 1 - Math.exp(-dt * 10));
    } else {
      // Turn to face the car's side, then start the choreography.
      const faceYaw = state.yaw - Math.PI / 2;
      c.vx = 0;
      c.vz = 0;
      c.yaw = lerpAngle(c.yaw, faceYaw, 1 - Math.exp(-dt * 12));
      if (Math.abs(angleDelta(c.yaw, faceYaw)) < 0.05) {
        loop.approaching = false;
        m.time = 0;
      }
    }
    if (node) {
      node.position.set(c.x, c.y, c.z);
      node.quaternion.setFromAxisAngle(up, c.yaw);
    }
    recordVehiclePose(runtime, null);
    return;
  }

  // ── Seated: drive ───────────────────────────────────────────────────────────────────────────
  if (m.phase === "seated") {
    const drive = consumeDriving();
    loop.input.throttle = drive.throttle;
    loop.input.steer = drive.steer;
    loop.input.handbrake = drive.handbrake;
    if (drive.cameraPressed) store.set({ camera: nextCameraMode(store.camera, spec.cockpit) });
    if (drive.resetPressed) resetCar(car);
    if (drive.interactPressed) {
      const clear = exitClear(car, collisionWorld);
      const refusal = beginExit(m, { speed: state.speed, clear });
      if (refusal) store.notify(refusal);
      else {
        loop.timeline = exitTimeline(spec);
        store.set({ phase: "exiting" });
      }
    }
    const carWorld = worldFor(collisionWorld, colliderPrefix(car.id));
    const ground = (x: number, z: number) => visualGroundHeight(collisionWorld, x, z) + 0.02;
    loop.accumulator += dt;
    while (loop.accumulator >= STEP) {
      snapshot(state, car.prev);
      const result = stepVehicle(state, m.phase === "seated" ? loop.input : IDLE_INPUT, spec, STEP, carWorld, ground);
      if (!result.collided) {
        loop.safeTimer += STEP;
        if (loop.safeTimer > 1 && Math.abs(state.speed) < 12) {
          car.lastSafe.x = state.x;
          car.lastSafe.z = state.z;
          car.lastSafe.yaw = state.yaw;
          loop.safeTimer = 0;
        }
      } else {
        loop.safeTimer = 0;
      }
      loop.accumulator -= STEP;
    }
    // Draw between the last two steps: smooth motion at any frame rate, without running the physics faster.
    interpolateView(car, loop.accumulator / STEP);
    syncColliders(car);
    loop.hudTimer -= dt;
    if (loop.hudTimer <= 0) {
      loop.hudTimer = 0.1;
      const kmh = Math.round(Math.abs(state.speed) * 3.6);
      store.set({ speedKmh: kmh, gear: state.speed > 0.3 ? "D" : state.speed < -0.3 ? "R" : "N", handbrake: loop.input.handbrake });
      const district = districtAt(state.x, state.z);
      store.setDistrict(car.id, district);
      useDistrictStore.getState().setCurrent(district, areaAt(state.x, state.z));
    }
  } else {
    loop.accumulator = 0;
    // Parked while getting in or out: let the body settle.
    stepVehicle(state, IDLE_INPUT, spec, dt, worldFor(collisionWorld, colliderPrefix(car.id)), (x, z) => visualGroundHeight(collisionWorld, x, z) + 0.02);
    snapshot(state, car.prev);
    snapshot(state, car.view);
    syncColliders(car);
  }

  // ── Choreography (getting in / out) ─────────────────────────────────────────────────────────
  const pose = driver.pose;
  const tl = loop.timeline;
  if ((m.phase === "entering" || m.phase === "exiting") && tl) {
    const phase = advance(m, dt, tl.duration);
    sampleTimeline(tl, phase === "seated" || phase === "onFoot" ? tl.duration : m.time, pose);
    followDoor(car.door, pose.door);
    if (phase === "seated") {
      store.set({ phase: "seated", camera: "thirdPerson" });
    } else if (phase === "onFoot") {
      finishExit(car, runtime, collisionWorld);
      store.set({ phase: "onFoot", vehicleId: null, vehicleName: null, speedKmh: 0, gear: "N", handbrake: false });
      store.setDistrict(car.id, districtAt(state.x, state.z));
      recordVehiclePose(runtime, null);
      return;
    }
  } else if (m.phase === "seated") {
    loop.timeline ??= enterTimeline(spec);
    sampleTimeline(loop.timeline, Infinity, pose);
    followDoor(car.door, pose.door);
  }

  // Place the body: car body matrix (as drawn) × the choreography's root and heading.
  carBodyMatrix(car.view, bodyMatrix);
  local.makeRotationY(pose.yaw).setPosition(pose.root[0], pose.root[1], pose.root[2]);
  world.multiplyMatrices(bodyMatrix, local);
  if (node) {
    world.decompose(node.position, node.quaternion, scale);
    const hidden = m.phase === "seated" ? spec.sealed : loop.timeline?.hidden && m.time >= loop.timeline.hidden[0] && m.time < loop.timeline.hidden[1];
    if (hidden) node.visible = false;
  }
  v.setFromMatrixPosition(world);
  c.x = v.x;
  c.z = v.z;
  c.y = Math.max(terrainAt(collisionWorld, v.x, v.z), v.y);
  c.vx = 0;
  c.vz = 0;
  c.vy = 0;
  c.grounded = true;
  c.yaw = car.view.yaw + pose.yaw;

  writePoseFrame(loop.frame, car, pose, bodyMatrix, loop.input);
  recordVehiclePose(runtime, loop.frame);
}

function angleDelta(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function lerpAngle(a: number, b: number, t: number): number {
  return a + angleDelta(a, b) * t;
}

/** The spot beside the driver's door must be free of walls and other cars to get out there. */
function exitClear(car: VehicleRuntime, collisionWorld: CollisionWorld): boolean {
  doorsideWorld(car, w);
  const r = resolveCircle(worldFor(collisionWorld, colliderPrefix(car.id)), w.x, w.z, CHARACTER_RADIUS, terrainAt(collisionWorld, w.x, w.z), 0.35);
  return !r.collided;
}

function finishExit(car: VehicleRuntime, runtime: CharacterRuntime, collisionWorld: CollisionWorld): void {
  doorsideWorld(car, w);
  const c = runtime.character;
  const r = resolveCircle(collisionWorld, w.x, w.z, CHARACTER_RADIUS, terrainAt(collisionWorld, w.x, w.z), 0.35);
  c.x = r.x;
  c.z = r.z;
  c.y = terrainAt(collisionWorld, r.x, r.z);
  c.vx = c.vy = c.vz = 0;
  c.grounded = true;
  c.yaw = car.state.yaw;
  runtime.cameraYaw = car.state.yaw + Math.PI;
  car.state.speed = 0;
  snapshot(car.state, car.prev);
  snapshot(car.state, car.view);
  syncColliders(car);
}

/** R: back to the last spot where the car touched nothing, stopped and straight. */
function resetCar(car: VehicleRuntime): void {
  const s = car.state;
  s.x = car.lastSafe.x;
  s.z = car.lastSafe.z;
  s.yaw = car.lastSafe.yaw;
  s.speed = 0;
  s.steer = 0;
  s.yawRate = 0;
  s.pitch = s.pitchRate = s.roll = s.rollRate = 0;
  snapshot(s, car.prev);
  snapshot(s, car.view);
  syncColliders(car);
}

const target = new Vector3();

/** World-space goals for the avatar's limbs, head and torso from the choreography and the car's motion. */
function writePoseFrame(f: DriverPoseFrame, car: VehicleRuntime, pose: typeof driver.pose, body: Matrix4, input: VehicleInput): void {
  const { spec, state } = car;
  const { sill } = anchors(spec);
  forward.set(0, 0, 1).transformDirection(body);

  f.sit = pose.sit;
  f.duck = pose.duck;
  const driving = pose.hands > 0.99;
  f.lean = driving ? Math.max(-0.12, Math.min(0.12, -state.longAccel * 0.012)) : 0;
  // Lean out toward the door (the body's left, negative roll) to reach it from the seat.
  f.roll = (driving ? Math.max(-0.1, Math.min(0.1, state.latAccel * 0.012)) : 0) - pose.lean * 0.42;
  f.headYaw = driving ? Math.max(-0.45, Math.min(0.45, state.steer * 0.7 + input.steer * 0.08)) : 0;
  f.headPitch = driving ? Math.max(-0.08, Math.min(0.08, state.longAccel * 0.006)) : 0;

  // Legs: from the ground outside (with a lift over the sill) to the pedals.
  const legGoal = (g: DriverPoseFrame["legLeft"], amount: number, pedal: readonly number[], outsideZ: number) => {
    const outsideX = sill[0] + 0.3;
    const lift = Math.sin(Math.PI * Math.min(1, Math.max(0, amount))) * 0.3;
    toWorld(body, [lerp(outsideX, pedal[0]!, amount), lerp(0.09, pedal[1]! + 0.03, amount) + lift, lerp(outsideZ, pedal[2]!, amount)], g.target);
    g.pole.copy(forward).addScaledVector(up, 0.5);
    g.weight = Math.min(1, pose.sit * 2.2 + amount * 2);
  };
  legGoal(f.legLeft, pose.legLeft, spec.pedals.left, spec.hip[2] + 0.12);
  legGoal(f.legRight, pose.legRight, spec.pedals.right, spec.hip[2] - 0.15);

  // Arms: the right hand reaches the handle; both hands hold the wheel at a quarter to three, turning with it.
  const s = spec.steering;
  const a = offset.set(s.axis[0], s.axis[1], s.axis[2]).normalize();
  const wheelTurn = Math.max(-1.1, Math.min(1.1, state.steer * spec.tuning.steeringRatio));
  const grip = (g: DriverPoseFrame["armLeft"], side: number) => {
    // A rim point: across the wheel (car +X for the left hand), turned with the wheel about its axis.
    target.set(side, 0, 0).addScaledVector(a, -a.x * side).normalize().multiplyScalar(s.radius * 0.95);
    target.applyQuaternion(quat.setFromAxisAngle(a, wheelTurn)).add(v.set(s.pivot[0], s.pivot[1], s.pivot[2]));
    toWorld(body, [target.x, target.y, target.z], g.target);
    g.pole.set(side * 0.6, -1, -0.3).transformDirection(body);
    g.weight = pose.hands;
  };
  grip(f.armLeft, 1);
  grip(f.armRight, -1);

  // Hands on the door: the target rides on the door as it swings, so the door moves with the hand.
  const doorHand = (g: DriverPoseFrame["armLeft"], point: readonly number[], weight: number, pole: readonly [number, number, number]) => {
    if (weight <= g.weight) return;
    doorPointWorld(spec, point, car.door.amount, body, g.target);
    g.pole.set(pole[0], pole[1], pole[2]).transformDirection(body);
    g.weight = weight;
  };
  doorHand(f.armLeft, spec.door.outerHandle, pose.outerLeft, [0.4, -1, -0.4]);
  doorHand(f.armLeft, spec.door.innerGrip, pose.innerLeft, [0.6, -1, -0.2]);
  doorHand(f.armRight, spec.door.pushPoint, pose.pushRight, [-0.5, -0.6, -0.4]);
}

const doorPoint = new Vector3();

/** A point on the driver's door (door frame, hinge-relative) in the world, with the door open by `amount`. */
function doorPointWorld(spec: VehicleRuntime["spec"], point: readonly number[], amount: number, body: Matrix4, out: Vector3): Vector3 {
  doorPoint.set(point[0]!, point[1]!, point[2]!).applyAxisAngle(up, spec.door.openAngle * amount);
  doorPoint.x += spec.door.pivot[0];
  doorPoint.y += spec.door.pivot[1];
  doorPoint.z += spec.door.pivot[2];
  return out.copy(doorPoint).applyMatrix4(body);
}

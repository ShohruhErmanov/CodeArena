import { Euler, Matrix4, Quaternion, Vector3, type Object3D } from "three";
import type { CharacterState } from "@/features/character/controllers/characterController";
import { consumeMovement } from "@/features/character/input/inputStore";
import { groundHeightAt, resolveCircle, type CollisionWorld } from "@/features/character/physics/collision";
import { orbitCamera, recordVehiclePose, type CharacterRuntime } from "@/features/character/runtime";
import { createPoseFrame, type DriverPoseFrame } from "@/features/vehicles/avatar/driverPose";
import { areaAt } from "@/features/world/openworld/areas";
import { districtAt } from "@/features/world/config/districts";
import { drawnHeight, visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { BESIDE, FRONT, MODEL, REAR, RIDE, WHEELBASE, type Point } from "../config/scooter";
import { BODY_DOWN, BODY_UP, DECK_RIGHT, DISMOUNT, mixPoint, MOUNT, sampleMove } from "../moves";
import { stepRide, type RideInput } from "../physics";
import { inFrontOf, parkScooter, scooter, syncColliders, toLocal, toWorld } from "../runtime";
import { useScooterStore } from "../store";
import { poseRider, type Rider } from "./scooterPose";

const STEP = 1 / 60;
const MAX_FRAME = 0.1;
const WALK_SPEED = 1.6;
/** Radius of the ground one needs to stand on, metres. */
const STAND_ROOM = 0.25;
/** Longest walk to its side; whoever does not get there in this time is let go, s. */
const PATIENCE = 5;
/** The camera comes behind the scooter again this long after the player looked around, s. */
const LOOK_AROUND = 1.5;

export interface ScooterLoop {
  /** Put on the ground of this world once. */
  settled: boolean;
  accumulator: number;
  frame: DriverPoseFrame;
  /** Where the player goes first to get around the scooter; null once it is behind them. */
  corner: [number, number] | null;
  input: RideInput;
  /** The camera's direction after the last frame, and how long it has been left alone. */
  cameraYaw: number;
  untouched: number;
  hudTimer: number;
}

export const createScooterLoop = (): ScooterLoop => ({ settled: false, accumulator: 0, frame: createPoseFrame(), corner: null, input: { throttle: 0, steer: 0 }, cameraYaw: 0, untouched: LOOK_AROUND, hudTimer: 0 });

const delta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const matrix = new Matrix4();
const turn = new Quaternion();
const euler = new Euler();
const at = new Vector3();
const unit = new Vector3(1, 1, 1);

/** The scooter's own frame in the world: on its wheels, leaning and following the ground. */
export function scooterMatrix(out: Matrix4): Matrix4 {
  const { ride, y, pitch } = scooter;
  return out.compose(at.set(ride.x, y, ride.z), turn.setFromEuler(euler.set(pitch, ride.yaw, -ride.lean, "YXZ")), unit);
}

const REACH_UP = 0.4;
const wheelGround = (world: CollisionWorld, along: number) => visualGroundHeight(world, ...toWorld(0, along), scooter.y + REACH_UP);

/** Stands it on the ground under both wheels; kerbs are taken over a few frames. */
function settle(world: CollisionWorld, dt: number): void {
  const [front, rear] = [wheelGround(world, FRONT), wheelGround(world, REAR)];
  const share = 1 - Math.exp(-18 * dt);
  scooter.y += (rear + ((front - rear) * -REAR) / WHEELBASE - scooter.y) * share;
  scooter.pitch += (Math.atan2(rear - front, WHEELBASE) - scooter.pitch) * share;
}

function setPhase(phase: typeof scooter.phase): void {
  scooter.phase = phase;
  scooter.time = 0;
  syncColliders();
  useScooterStore.getState().set({ phase, nearby: false });
}

/** Room for the player on its left side: nothing solid, and no step up or down. */
function roomBeside(world: CollisionWorld): boolean {
  const [x, z] = toWorld(BESIDE[0], BESIDE[2]);
  const y = groundHeightAt(world, x, z, scooter.y + REACH_UP);
  if (Math.abs(y - scooter.y) > 0.35) return false;
  const free = resolveCircle(world, x, z, STAND_ROOM, y, 0.3);
  return Math.hypot(free.x - x, free.z - z) < 0.02;
}

/** After fast travel the scooter comes along, if there is room beside the player. */
export function bringScooter(world: CollisionWorld, player: Readonly<CharacterState>): void {
  const spot = inFrontOf(player);
  const [sin, cos] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
  scooter.phase = "approach"; // its own colliders are not in the way
  syncColliders();
  const heights: number[] = [];
  const free = [FRONT, 0, REAR].every((along) => {
    const [x, z] = [spot.x + sin * along, spot.z + cos * along];
    heights.push(visualGroundHeight(world, x, z, player.y + REACH_UP));
    const { x: fx, z: fz } = resolveCircle(world, x, z, RIDE.radius, player.y, RIDE.kerb);
    return Math.hypot(fx - x, fz - z) < 0.01;
  });
  const level = heights.length === 3 && Math.max(...heights) - Math.min(...heights) < 0.25 && Math.abs(heights[1]! - player.y) < 0.4;
  if (free && level) parkScooter(spot, heights[1]!);
  else setPhase("parked");
}

/** The body stands where the scooter's frame says, for everything that asks for the player: map, people, traffic. */
function carryPlayer(c: CharacterState, world: CollisionWorld, root: Point, yaw: number): void {
  const [x, z] = toWorld(root[0], root[2]);
  Object.assign(c, { x, z, y: groundHeightAt(world, x, z, scooter.y + REACH_UP), yaw, vx: 0, vz: 0, vy: 0, grounded: true });
}

/** Around the nearer end when the scooter stands between the player and its left side. */
function cornerFor(x: number, z: number): [number, number] | null {
  const [side, along] = toLocal(x, z);
  if (side >= 0.3) return null;
  if (along > FRONT + 0.1) return [0.5, FRONT + 0.4];
  return along < REAR - 0.1 && side > -0.2 ? null : [0, REAR - 0.55];
}

/** One frame of walking to `goal`; true when there. */
function walkTo(c: CharacterState, goal: readonly [number, number], near: number, dt: number): boolean {
  const [dx, dz] = [goal[0] - c.x, goal[1] - c.z];
  const distance = Math.hypot(dx, dz);
  if (distance <= near) return true;
  const share = Math.min(1, (WALK_SPEED * dt) / distance);
  c.x += dx * share;
  c.z += dz * share;
  // Slower over the last steps.
  const speed = Math.min(WALK_SPEED, distance / Math.max(dt, 1e-3));
  c.vx = (dx / distance) * speed;
  c.vz = (dz / distance) * speed;
  c.yaw += delta(c.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-dt * 10));
  return false;
}

function runApproach(loop: ScooterLoop, runtime: CharacterRuntime, world: CollisionWorld, node: Object3D | null, dt: number): void {
  const c = runtime.character;
  if (loop.corner) {
    if (walkTo(c, toWorld(...loop.corner), 0.15, dt)) loop.corner = null;
  } else if (walkTo(c, toWorld(BESIDE[0], BESIDE[2]), 0.03, dt)) {
    c.vx = c.vz = 0;
    c.yaw += delta(c.yaw, scooter.ride.yaw) * (1 - Math.exp(-dt * 9));
    if (Math.abs(delta(c.yaw, scooter.ride.yaw)) < 0.05) setPhase("mounting");
  }
  c.y = groundHeightAt(world, c.x, c.z, c.y + REACH_UP);
  recordVehiclePose(runtime, null);
  if (node) {
    node.position.set(c.x, drawnHeight(c), c.z);
    node.rotation.set(0, c.yaw, 0);
  }
  if (scooter.phase === "approach" && scooter.time > PATIENCE) setPhase("parked");
}

/** Walls and posts: each wheel is pushed out by itself, so the scooter turns along what it grazes and stops at what it meets. */
function collide(world: CollisionWorld): void {
  const { ride } = scooter;
  const push = (along: number) => {
    const [x, z] = toWorld(0, along);
    return resolveCircle(world, x, z, RIDE.radius, scooter.y, RIDE.kerb);
  };
  const [front, rear] = [push(FRONT), push(REAR)];
  if (!front.collided && !rear.collided) return;
  const [oldX, oldZ] = [ride.x, ride.z];
  ride.yaw += delta(ride.yaw, Math.atan2(front.x - rear.x, front.z - rear.z));
  const share = -REAR / WHEELBASE;
  ride.x = rear.x + (front.x - rear.x) * share;
  ride.z = rear.z + (front.z - rear.z) * share;
  // What the wall took of the way of this step, it takes of the speed.
  const lost = (oldX - ride.x) * Math.sin(ride.yaw) + (oldZ - ride.z) * Math.cos(ride.yaw);
  const way = ride.speed * STEP;
  if (Math.abs(way) > 1e-5) ride.speed *= Math.max(0, Math.min(1, 1 - lost / way));
}

/** Read once a frame: getting off means braking first. */
function readInput(loop: ScooterLoop, world: CollisionWorld): void {
  const { x, y, interactPressed } = consumeMovement();
  loop.input.throttle = Math.max(-1, Math.min(1, y * 1.42)); // a key pressed together with a turn is still fully pressed
  loop.input.steer = Math.max(-1, Math.min(1, -x * 1.42));
  if (interactPressed) scooter.stopping = !scooter.stopping;
  if (!scooter.stopping) return;
  loop.input.throttle = Math.abs(scooter.ride.speed) > 0.05 ? -Math.sign(scooter.ride.speed) : 0;
  if (Math.abs(scooter.ride.speed) > 0.05) return;
  scooter.ride.speed = 0;
  if (scooter.foot.support < 0.97) return;
  scooter.stopping = false;
  if (roomBeside(world)) setPhase("dismounting");
  else useScooterStore.getState().refuse();
}

function followHeading(loop: ScooterLoop, runtime: CharacterRuntime, dt: number): void {
  loop.untouched = Math.abs(delta(loop.cameraYaw, runtime.cameraYaw)) > 1e-4 ? 0 : loop.untouched + dt;
  const { speed, yaw } = scooter.ride;
  if (loop.untouched > LOOK_AROUND && speed > 0.5) {
    const turnBy = delta(runtime.cameraYaw, yaw + Math.PI) * (1 - Math.exp(-dt * 2.2 * Math.min(1, speed / 3)));
    orbitCamera(runtime, turnBy, 0, (pitch) => pitch);
  }
  loop.cameraYaw = runtime.cameraYaw;
}

function runRide(loop: ScooterLoop, runtime: CharacterRuntime, world: CollisionWorld, dt: number): Rider {
  readInput(loop, world);
  const { ride, foot } = scooter;
  loop.accumulator += dt;
  let footLeft: Point = foot.position;
  while (loop.accumulator >= STEP) {
    loop.accumulator -= STEP;
    stepRide(ride, loop.input, STEP);
    collide(world);
    scooter.spin += (ride.speed * STEP) / MODEL.wheelRadius;
    footLeft = foot.step(ride.speed, loop.input.throttle, toLocal, toWorld, STEP);
  }
  settle(world, dt);
  const down = foot.support;
  const root = mixPoint(BODY_UP, BODY_DOWN, down);
  const bodyYaw = 0.3 * (1 - down);
  carryPlayer(runtime.character, world, root, ride.yaw + bodyYaw);
  followHeading(loop, runtime, dt);
  return {
    root, footLeft: [...footLeft], footRight: [...DECK_RIGHT], handLeft: 1, handRight: 1, legs: 1, gaze: 0, bodyYaw,
    // Against the pull of the motor and the brake.
    lean: 0.07 + Math.max(-0.12, Math.min(0.08, ride.accel * 0.03)) + 0.03 * down,
    leftToes: foot.on === "deck" ? 0.3 : 0.1,
  };
}

function runMove(runtime: CharacterRuntime, world: CollisionWorld): Rider {
  const move = scooter.phase === "mounting" ? MOUNT : DISMOUNT;
  consumeMovement(); // E pressed twice must not throw the rider off again
  const { stand, ...frame } = sampleMove(move, scooter.time);
  scooter.stand = stand;
  carryPlayer(runtime.character, world, frame.root, scooter.ride.yaw);
  const rider: Rider = { ...frame, bodyYaw: 0, lean: 0.1 * frame.handRight, leftToes: 0.1 * frame.legs };
  if (scooter.time < move.duration) return rider;
  if (scooter.phase === "mounting") {
    scooter.foot.reset();
    setPhase("riding");
  } else {
    parkScooter(scooter.ride, scooter.y);
    settle(world, 1);
    scooter.justLeft = true;
    useScooterStore.getState().set({ phase: "parked", speedKmh: 0 });
  }
  return rider;
}

/** One frame of the scooter, after the cars and before the player on foot and the camera. */
export function runScooterFrame(loop: ScooterLoop, runtime: CharacterRuntime, world: CollisionWorld, node: Object3D | null, seconds: number): void {
  const dt = Math.min(seconds, MAX_FRAME);
  const c = runtime.character;
  const { requested } = scooter;
  scooter.requested = false;
  if (scooter.phase === "parked") {
    if (!loop.settled) settle(world, 1);
    loop.settled = true;
    if (!requested) return;
    if (!roomBeside(world)) return useScooterStore.getState().refuse();
    loop.corner = cornerFor(c.x, c.z);
    loop.accumulator = 0;
    loop.cameraYaw = runtime.cameraYaw;
    loop.untouched = LOOK_AROUND;
    setPhase("approach");
  }
  // Travelling from the map ends the ride where it is; the player on foot travels in this same frame.
  if (useDistrictStore.getState().travelRequest) {
    parkScooter(scooter.ride, scooter.y);
    useScooterStore.getState().set({ phase: "parked", speedKmh: 0 });
    recordVehiclePose(runtime, null);
    return;
  }
  scooter.time += dt;
  if (scooter.phase === "approach") {
    consumeMovement();
    return runApproach(loop, runtime, world, node, dt);
  }

  const rider = scooter.phase === "riding" ? runRide(loop, runtime, world, dt) : runMove(runtime, world);
  scooterMatrix(matrix);
  const groundUnder = ([x, height, z]: Point) => (height >= MODEL.deck - 0.01 ? 0 : (visualGroundHeight(world, ...toWorld(x, z), scooter.y + REACH_UP) - scooter.y) * (1 - height / MODEL.deck));
  poseRider(loop.frame, node, matrix, rider, scooter.ride.steer, groundUnder);
  recordVehiclePose(runtime, loop.frame);

  useInteractionStore.getState().setNearby(null);
  useDistrictStore.getState().setCurrent(districtAt(c.x, c.z), areaAt(c.x, c.z));
  loop.hudTimer -= dt;
  if (loop.hudTimer <= 0) {
    loop.hudTimer = 0.1;
    useScooterStore.getState().set({ speedKmh: Math.round(Math.abs(scooter.ride.speed) * 3.6) });
  }
}

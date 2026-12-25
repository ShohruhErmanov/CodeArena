import { Vector3, type Object3D } from "three";
import { groundHeightAt } from "@/features/character/physics/collision";
import { recordVehiclePose, type CharacterRuntime } from "@/features/character/runtime";
import { consumeMovement } from "@/features/character/input/inputStore";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useSessionStore } from "@/features/session/sessionStore";
import { createPoseFrame, type DriverPoseFrame } from "@/features/vehicles/avatar/driverPose";
import { surfaceLiftAt } from "@/features/world/config/worldLayout";
import { BUILDINGS_BY_ID } from "@/features/world/config/buildings";
import { COMPANY_INTERIORS, STREAM_IN, STREAM_OUT, STREAM_SWITCH } from "../data/companies";
import { useInteriorStore } from "../store";
import { isShut, OPEN_ANGLE, stepSwing } from "./doors";
import { floorAtHeight, roomAt } from "./interiorPlan";
import { createSession, getSession, inCab, setPendingEntry, setSession, stationById, takePendingEntry, type InteriorSession } from "./interiorState";
import { advancePassage, createPassage, passageGoal, type Direction } from "./passage";

const MAX_FRAME = 0.1;
const WALK = 1.45;
const STEP_RATE = 13;
/** Coffee machine: brewing, then the cup waits a while. */
const BREW_SECONDS = 4;
const CUP_SECONDS = 24;

export interface InteriorLoop {
  pose: DriverPoseFrame;
}
export const createInteriorLoop = (): InteriorLoop => ({ pose: createPoseFrame() });

function angleDelta(a: number, b: number): number {
  const d = (((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2);
  return d - Math.PI;
}

/** From a point to the walls of a building on the ground, metres. */
function distanceTo(id: string, x: number, z: number): number {
  const b = BUILDINGS_BY_ID.get(id);
  if (!b) return Infinity;
  return Math.hypot(Math.max(0, Math.abs(x - b.center[0]) - b.size[0] / 2), Math.max(0, Math.abs(z - b.center[1]) - b.size[1] / 2));
}

/** Keeps the rooms of the nearest building loaded: one interior at a time, and none far from all of them. */
function stream(x: number, z: number): void {
  const store = useInteriorStore.getState();
  if (store.phase !== "outside") return;
  let nearest: string | null = null;
  let near = STREAM_IN;
  for (const { id } of COMPANY_INTERIORS) {
    const d = distanceTo(id, x, z);
    if (d < near) [nearest, near] = [id, d];
  }
  if (store.companyId) {
    const d = distanceTo(store.companyId, x, z);
    if (nearest === store.companyId || (d <= STREAM_OUT && (!nearest || near > d - STREAM_SWITCH))) return;
    setSession(null);
    setPendingEntry(null);
    store.set({ companyId: null, load: "none", floorId: null, roomId: null, lift: null });
  }
  const session = nearest ? createSession(nearest) : null;
  if (!session) return;
  setSession(session);
  store.set({ companyId: nearest, load: "loading" });
}

function begin(session: InteriorSession, direction: Direction): void {
  session.passage = createPassage(direction);
  useInteriorStore.getState().set({ phase: direction === "in" ? "entering" : "leaving" });
  useInteractionStore.getState().setNearby(null);
}

/** Puts the player on the pavement in front of the door, without a walk: fast travel, or rooms that failed to load. */
export function leaveAtOnce(runtime: CharacterRuntime): void {
  const s = getSession();
  if (!s || useInteriorStore.getState().phase === "outside") return;
  const { outside } = s.plan.layout.entrance;
  const c = runtime.character;
  const x = s.plan.origin[0] + outside[0];
  const z = s.plan.origin[1] + outside[1] + 0.4;
  Object.assign(c, { x, z, y: surfaceLiftAt(x, z), vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true });
  s.passage = null;
  recordVehiclePose(runtime, null);
  useInteractionStore.getState().close();
  useInteriorStore.getState().set({ phase: "outside", floorId: null, roomId: null, lift: null });
}

/** Depth in front of and behind the entrance that its leaves sweep, with room for a body. */
const SWING_ROOM = 1.42;

const hinge = new Vector3();

/** Point on an entrance or room leaf, `along` metres from its hinge, on the side the hand comes from. */
function onLeaf(out: Vector3, x: number, y: number, z: number, yaw: number, along: number): Vector3 {
  return out.set(x + Math.cos(yaw) * along, y, z - Math.sin(yaw) * along);
}

function stepPassage(loop: InteriorLoop, s: InteriorSession, runtime: CharacterRuntime, node: Object3D | null, dt: number): void {
  const p = s.passage!;
  const c = runtime.character;
  const { layout, origin, world } = s.plan;
  const swing = p.direction === "in" ? s.entrance.east : s.entrance.west;
  consumeMovement(); // presses made on the way do nothing, now or later
  const goal = passageGoal(p, layout, swing.amount);
  const dx = goal.at[0] + origin[0] - c.x;
  const dz = goal.at[1] + origin[1] - c.z;
  const distance = Math.hypot(dx, dz);
  const walking = p.step !== "push" && distance > 0.04;
  if (walking) {
    const k = Math.min(1, (WALK * dt) / distance);
    c.x += dx * k;
    c.z += dz * k;
    c.vx = (dx / distance) * WALK;
    c.vz = (dz / distance) * WALK;
  } else c.vx = c.vz = 0;
  const heading = walking && distance > 0.25 ? Math.atan2(dx, dz) : goal.yaw;
  c.yaw += angleDelta(c.yaw, heading) * (1 - Math.exp(-dt * 9));

  const ground = Math.max(groundHeightAt(world, c.x, c.z, c.y + 0.45), surfaceLiftAt(c.x, c.z));
  c.y += (ground - c.y) * (1 - Math.exp(-dt * STEP_RATE));
  c.vy = 0;
  c.grounded = true;
  if (node) {
    node.position.set(c.x, c.y, c.z);
    node.rotation.set(0, c.yaw, 0);
  }
  // The camera swings round behind the walker.
  const ease = 1 - Math.exp(-dt * 2.6);
  runtime.cameraYaw += angleDelta(runtime.cameraYaw, goal.yaw + Math.PI) * ease;
  runtime.cameraPitch += (0.16 - runtime.cameraPitch) * ease;

  // Both leaves turn against their closed direction: the east one inwards, the west one outwards.
  if (goal.push > 0) swing.target = -1;
  loop.pose.armLeft.weight = goal.hand;
  if (goal.hand > 0) {
    const yaw = (goal.leaf === 1 ? Math.PI : 0) + swing.amount * OPEN_ANGLE;
    onLeaf(loop.pose.armLeft.target, origin[0] + goal.leaf * 1.22, layout.floors[0]!.y + 1.18, origin[1] + layout.entrance.z + (p.direction === "in" ? 0.07 : -0.07), yaw, 1.05);
    loop.pose.armLeft.pole.set(0, -1, 0);
    recordVehiclePose(runtime, loop.pose);
  } else recordVehiclePose(runtime, null);

  const outcome = advancePassage(p, distance, Math.abs(angleDelta(c.yaw, goal.yaw)), swing.amount, dt);
  if (outcome === "running") return;
  const entered = (p.direction === "in") === (outcome === "arrived");
  if (outcome === "failed") useInteriorStore.getState().notify("blocked");
  s.passage = null;
  s.calm = 1.2;
  c.vx = c.vz = 0;
  c.y = ground;
  recordVehiclePose(runtime, null);
  useInteriorStore.getState().set(entered ? { phase: "inside" } : { phase: "outside", floorId: null, roomId: null, lift: null });
}

/** A hand on the lever of a room door while it starts to open. */
function reachForDoor(loop: InteriorLoop, s: InteriorSession, runtime: CharacterRuntime): boolean {
  const c = runtime.character;
  const [ox, oz] = s.plan.origin;
  for (const door of s.doors) {
    const { swing, plan } = door;
    const opened = Math.abs(swing.amount);
    if (swing.target === 0 || opened > 0.6 || Math.abs(c.y - plan.floor.y) > 0.4) continue;
    onLeaf(hinge, plan.hinge[0] + ox, plan.floor.y + 1.03, plan.hinge[1] + oz, door.yaw, 0.85);
    const dx = hinge.x - c.x;
    const dz = hinge.z - c.z;
    const away = Math.hypot(dx, dz);
    // Only in front of the body, and within an arm's length.
    if (away > 0.85 || (dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)) / away < 0.35) continue;
    const goal = dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw) > 0 ? loop.pose.armLeft : loop.pose.armRight;
    loop.pose.armLeft.weight = loop.pose.armRight.weight = 0;
    goal.target.copy(hinge);
    goal.pole.set(0, -1, 0);
    goal.weight = Math.min(1, opened * 8 + 0.2) * Math.min(1, (0.6 - opened) * 5);
    return true;
  }
  return false;
}

/** What E does at a station. Objects with something to read open the shared panel. */
export function activateStation(id: string, runtime: CharacterRuntime): void {
  const s = getSession();
  const station = stationById(id);
  if (!s || !station) return;
  const c = runtime.character;
  const store = useInteriorStore.getState();
  switch (station.kind) {
    case "exit":
      begin(s, "out");
      return;
    case "door":
      if (station.door!.plan.spec.access === "signed-in" && useSessionStore.getState().status !== "authenticated") store.notify("signIn");
      else station.door!.push(c.x - s.plan.origin[0], c.z - s.plan.origin[1]);
      return;
    case "lift-call":
      s.lift?.request(station.floorId);
      return;
    case "coffee":
      s.brew = 0;
      store.notify("brewing");
      return;
    default:
      useInteractionStore.getState().open(id);
  }
}

export const requestLiftFloor = (floorId: string): boolean => getSession()?.lift?.request(floorId) ?? false;

/**
 * One frame of the interiors, before the character and the cameras: loading near a building, going through its entrance,
 * doors, lift and coffee machine, and the few facts the interface shows.
 */
export function runInteriorFrame(loop: InteriorLoop, runtime: CharacterRuntime, node: Object3D | null, delta: number): void {
  const dt = Math.min(delta, MAX_FRAME);
  const c = runtime.character;
  stream(c.x, c.z);
  const s = getSession();
  if (!s) return;
  const store = useInteriorStore.getState();
  if (store.load === "error" && store.phase !== "outside") {
    leaveAtOnce(runtime);
    store.notify("unavailable");
    return;
  }

  const waiting = takePendingEntry();
  if (waiting && store.load === "ready" && store.phase === "outside") {
    setPendingEntry(null);
    const { outside } = s.plan.layout.entrance;
    // Whoever walked off while the rooms were loading has changed their mind.
    if (c.grounded && Math.hypot(c.x - s.plan.origin[0] - outside[0], c.z - s.plan.origin[1] - outside[1]) < 9) begin(s, "in");
  } else if (waiting && store.load === "error") setPendingEntry(null);

  s.calm = Math.max(0, s.calm - dt);
  if (s.passage) stepPassage(loop, s, runtime, node, dt);

  // The entrance falls shut once neither the visitor nor the camera is where its leaves swing.
  const x = c.x - s.plan.origin[0];
  const z = c.z - s.plan.origin[1];
  const reach = Math.cos(runtime.cameraPitch) * runtime.cameraDistance;
  const doorway = [[x, z], [x + Math.sin(runtime.cameraYaw) * reach, z + Math.cos(runtime.cameraYaw) * reach]].some(
    ([px, pz]) => Math.abs(pz! - s.plan.layout.entrance.z) < SWING_ROOM && Math.abs(px!) < 1.6,
  );
  s.plan.facade.seeThrough = s.passage !== null; // the camera follows through the doorway
  for (const swing of [s.entrance.west, s.entrance.east]) {
    if (!s.passage && !doorway) swing.target = 0;
    if (!isShut(swing) || swing.target !== 0) stepSwing(swing, dt);
  }

  const inside = useInteriorStore.getState().phase === "inside";
  const floor = floorAtHeight(s.plan.layout, c.y);
  for (const door of s.doors) door.step(dt, inside && door.plan.floor === floor ? { x, z } : null);
  if (inside) recordVehiclePose(runtime, reachForDoor(loop, s, runtime) ? loop.pose : null);

  if (s.lift) {
    const { center, frontZ } = s.plan.layout.lift!;
    s.lift.step(dt, inside && floor === s.lift.floor && Math.abs(x - center[0]) < 0.8 && Math.abs(z - frontZ) < 0.42);
  }
  if (s.brew !== null) {
    const before = s.brew;
    s.brew += dt;
    if (before < BREW_SECONDS && s.brew >= BREW_SECONDS) store.notify("coffeeReady");
    if (s.brew > CUP_SECONDS) s.brew = null;
  }
  if (inside) {
    store.set({
      floorId: floor.id,
      roomId: roomAt(s.plan.layout, floor.id, x, z)?.id ?? null,
      lift: s.lift && { phase: s.lift.phase, floorId: s.lift.floor.id, inside: inCab(s, c.x, c.z) },
    });
  }
}

export const cupReady = (s: InteriorSession): boolean => s.brew !== null && s.brew >= BREW_SECONDS;

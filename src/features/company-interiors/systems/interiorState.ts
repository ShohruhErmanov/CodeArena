import { speedFactor } from "@/features/economy/effects";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { DEFAULT_CONTROLLER_CONFIG, type ControllerConfig } from "@/features/character/controllers/characterController";
import { DEFAULT_FOLLOW_CAMERA, type FollowCameraConfig } from "@/features/character/camera/followCamera";
import type { Interactable } from "@/features/locations/interactions/proximity";
import { BUILDINGS } from "@/features/world/config/buildings";
import { companyInterior } from "../data/companies";
import { useInteriorStore } from "../store";
import type { ObjectSpec, Point } from "../types";
import { createSwing, isShut, RoomDoor, type Swing } from "./doors";
import { floorAtHeight, planInterior, type InteriorPlan } from "./interiorPlan";
import { Lift } from "./lift";
import type { Passage } from "./passage";

/**
 * The live interior, kept at module level like the character and the cars: a quality change replaces the canvas
 * without throwing the visitor out. React reads store.ts instead.
 */
export type StationKind = ObjectSpec["kind"] | "door" | "exit" | "lift-call" | "lift-cab";

/** A place inside where E does something. Points are in the world, as everywhere in the interaction system. */
export interface Station extends Interactable {
  kind: StationKind;
  floorId: string;
  object?: ObjectSpec;
  door?: RoomDoor;
}

export interface InteriorSession {
  plan: InteriorPlan;
  /** West and east leaf of the entrance. */
  entrance: { west: Swing; east: Swing };
  doors: RoomDoor[];
  lift: Lift | null;
  stations: Station[];
  passage: Passage | null;
  /** Coffee: seconds since the button was pressed, or null. */
  brew: number | null;
  /** Seconds the camera still moves gently after going through the entrance. */
  calm: number;
}

let session: InteriorSession | null = null;
/** Building the visitor asked to enter while it was still loading. */
let pendingEntry: string | null = null;

export const getSession = (): InteriorSession | null => session;

export function createSession(id: string): InteriorSession | null {
  const company = companyInterior(id);
  const building = BUILDINGS.find((b) => b.id === id);
  if (!company || !building) return null;
  const plan = planInterior(company, building.center);
  const { origin, layout } = plan;
  const place = ([x, z]: Point): Point => [x + origin[0], z + origin[1]];
  const doors = plan.doors.map((d) => new RoomDoor(d, origin));
  const ground = layout.floors[0]!;
  const { lift } = layout;
  const stations: Station[] = [
    ...layout.interactions.map((object): Station => ({ id: `${id}:${object.id}`, kind: object.kind, point: place(object.at), radius: object.radius, floorId: object.floor, object })),
    ...doors.map((door): Station => ({ id: `${id}:${door.plan.spec.id}`, kind: "door", point: place(door.plan.middle), radius: 1.15, floorId: door.plan.floor.id, door })),
    { id: `${id}:exit`, kind: "exit", point: place([0, layout.entrance.z - 1]), radius: 1.5, floorId: ground.id },
    ...(lift
      ? layout.floors.flatMap((f): Station[] => [
          { id: `${id}:lift-${f.id}`, kind: "lift-call", point: place([lift.center[0], lift.lobbyZ]), radius: 1.1, floorId: f.id },
          { id: `${id}:cab-${f.id}`, kind: "lift-cab", point: place(lift.center), radius: 0.95, floorId: f.id },
        ])
      : []),
  ];
  return { plan, doors, lift: lift ? new Lift(plan) : null, entrance: { west: createSwing(), east: createSwing() }, stations, passage: null, brew: null, calm: 0 };
}

export function setSession(next: InteriorSession | null): void {
  session = next;
}

export const takePendingEntry = (): string | null => pendingEntry;
export function setPendingEntry(id: string | null): void {
  pendingEntry = id;
}

/** Asks to go in. True: handled here (now, or as soon as the rooms are loaded). False: nothing behind this door to show. */
export function requestEntry(id: string): boolean {
  if (!companyInterior(id)) return false;
  const store = useInteriorStore.getState();
  if (store.phase !== "outside") return true;
  if (store.companyId !== id || store.load === "error" || store.load === "none") return false;
  if (store.load === "loading") store.notify("loading");
  pendingEntry = id;
  return true;
}

export const hasInterior = (id: string): boolean => companyInterior(id) !== undefined;

const phase = () => useInteriorStore.getState().phase;

/** Going through the entrance: the interior loop owns the body, as the vehicle loop does around a car. */
export const inPassage = (): boolean => session !== null && (phase() === "entering" || phase() === "leaving");
export const isInside = (): boolean => session !== null && phase() === "inside";

/** The world to collide with: the rooms while in them, the city otherwise. */
export function playerWorld(city: CollisionWorld): CollisionWorld {
  return session && phase() !== "outside" ? session.plan.world : city;
}

/** Between desks and chairs people walk slower and need less room than on the street. */
const INDOOR_CONTROLLER: ControllerConfig = { ...DEFAULT_CONTROLLER_CONFIG, walkSpeed: 1.45, runSpeed: 3, radius: 0.24 };
/** On the street coffee and good shoes make quicker; made anew only when that changes. */
let street = { factor: 1, config: DEFAULT_CONTROLLER_CONFIG };
function streetController(): ControllerConfig {
  const factor = speedFactor();
  if (factor !== street.factor) {
    const { walkSpeed, runSpeed } = DEFAULT_CONTROLLER_CONFIG;
    street = { factor, config: { ...DEFAULT_CONTROLLER_CONFIG, walkSpeed: walkSpeed * factor, runSpeed: runSpeed * factor } };
  }
  return street.config;
}
export const controllerConfig = (): ControllerConfig => (isInside() ? INDOOR_CONTROLLER : streetController());

export interface CameraRules {
  config: FollowCameraConfig;
  /** Follow rate when something is in the way, 1/s. */
  pullIn: number;
  near: number;
}
const CITY_CAMERA: CameraRules = { config: DEFAULT_FOLLOW_CAMERA, pullIn: 28, near: 0.5 };
const INDOOR: FollowCameraConfig = { pivotHeight: 1.58, minDistance: 0.9, maxDistance: 3.4, minPitch: -0.15, maxPitch: 1.05, clearance: 0.22 };
const INDOOR_CAMERA: CameraRules = { config: INDOOR, pullIn: 16, near: 0.12 };
/** Close enough behind to follow through the open door. */
const PASSAGE_CAMERA: CameraRules = { config: { ...INDOOR, maxDistance: 2.5 }, pullIn: 5, near: 0.12 };

export function cameraRules(): CameraRules {
  if (!session || phase() === "outside") return CITY_CAMERA;
  return phase() !== "inside" || session.calm > 0 ? PASSAGE_CAMERA : INDOOR_CAMERA;
}

const inCab = (s: InteriorSession, x: number, z: number): boolean => {
  const { lift } = s.plan.layout;
  if (!lift) return false;
  const { center, cab, frontZ } = lift;
  const [ox, oz] = s.plan.origin;
  return Math.abs(x - ox - center[0]) < cab[0] / 2 && z - oz < frontZ && z - oz > center[1] - cab[1] / 2;
};

/** Somebody in the travelling cab moves exactly with its floor. */
export function carriedHeight(c: { x: number; y: number; z: number }): number | null {
  const lift = isInside() ? session!.lift : null;
  return lift?.phase === "moving" && inCab(session!, c.x, c.z) ? lift.y : null;
}

/**
 * Puts a rider on the cab floor before the controller steps. Without it a fast lift (the tower's) or a slow frame moves the
 * floor further than the controller looks for ground, and the rider drops into the shaft. Returns the height, or null.
 */
export function carryRider(c: { x: number; y: number; z: number; vy: number; grounded: boolean }): number | null {
  const lifted = carriedHeight(c);
  if (lifted !== null) Object.assign(c, { y: lifted, vy: 0, grounded: true });
  return lifted;
}

const NOTHING: Station[] = [];

/** What can be used where the visitor stands. */
export function stationsFor(c: { x: number; y: number; z: number }): readonly Station[] {
  if (!isInside()) return NOTHING;
  const s = session!;
  const floor = floorAtHeight(s.plan.layout, c.y);
  const riding = inCab(s, c.x, c.z);
  if ((riding && s.lift!.phase === "moving") || Math.abs(c.y - floor.y) > 0.5) return NOTHING;
  return s.stations.filter((station) => {
    if (station.floorId !== floor.id) return false;
    if (station.kind === "lift-cab") return riding;
    if (riding) return false;
    // Nothing to do at an open door, or at the lift when it is already waiting here.
    if (station.kind === "door") return isShut(station.door!.swing);
    if (station.kind === "lift-call") return s.lift!.phase !== "moving" && !(s.lift!.floor === floor && s.lift!.doors > 0.5);
    if (station.kind === "coffee") return s.brew === null;
    return true;
  });
}

export const stationById = (id: string | null): Station | undefined => (id ? session?.stations.find((s) => s.id === id) : undefined);
export { inCab };

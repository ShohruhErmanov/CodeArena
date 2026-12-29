import { raycastColliders, type CollisionWorld } from "@/features/character/physics/collision";
import { ownsHome } from "../ownedHomes";
import { INTERIORS, isHome } from "../plans";
import { FLOOR_Y, toWorld } from "../room";
import { laptopScreens } from "../screens/laptops";
import type { InteriorId, InteriorPlan, Screen } from "../types";

type Vec3 = readonly [number, number, number];

/** A monitor or laptop the player can sit down at. Everything is derived from the room's plan, in world coordinates. */
export interface Computer {
  id: string;
  interiorId: InteriorId;
  tile: string;
  /** Middle of the glass, and its axes: `normal` points at the person in front of it. */
  center: Vec3;
  normal: Vec3;
  right: Vec3;
  up: Vec3;
  width: number;
  height: number;
  /** Where one sits, and how close to it the prompt appears. */
  seat: readonly [number, number];
  radius: number;
}

/** From the glass to the chair, metres. */
export const SEAT_DISTANCE = 0.95;
const REACH = 1.25;
const EYE = 1.5;
/** How much turning the back on a screen counts against it, metres. */
const FACING_WEIGHT = 0.8;
/** The chosen screen is kept until another one is clearly better. */
const STICKY = 0.2;

function toComputer(plan: InteriorPlan, screen: Screen, index: number): Computer {
  const yaw = (screen.rot * Math.PI) / 180;
  const tilt = ((screen.tilt ?? 0) * Math.PI) / 180;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const [x, z] = toWorld(plan, screen.x, screen.z);
  const seat = [x + sin * SEAT_DISTANCE, z + cos * SEAT_DISTANCE] as const;
  return {
    id: `${plan.id}:computer-${index}`,
    interiorId: plan.id,
    tile: screen.tile,
    center: [x, FLOOR_Y + screen.y, z],
    normal: [sin * Math.cos(tilt), Math.sin(tilt), cos * Math.cos(tilt)],
    right: [cos, 0, -sin],
    up: [-sin * Math.sin(tilt), Math.cos(tilt), -cos * Math.sin(tilt)],
    width: screen.width,
    height: screen.height,
    seat,
    radius: REACH,
  };
}

const computersOf = (plan: InteriorPlan): Computer[] => [...plan.screens.filter((s) => s.computer), ...laptopScreens(plan)].map((s, i) => toComputer(plan, s, i));

export const COMPUTERS: Readonly<Record<InteriorId, readonly Computer[]>> = Object.fromEntries(Object.values(INTERIORS).map((plan) => [plan.id, computersOf(plan)])) as Record<InteriorId, Computer[]>;
/** Those the player may sit down at: not in a home that is only being looked at. */
export const computersIn = (id: InteriorId): readonly Computer[] => (isHome(id) && !ownsHome(id) ? [] : COMPUTERS[id]);

const BY_ID = new Map(Object.values(COMPUTERS).flat().map((c) => [c.id, c]));
export const computerById = (id: string): Computer | undefined => BY_ID.get(id);

function isInSight(computer: Computer, world: CollisionWorld, x: number, z: number): boolean {
  const origin: Vec3 = [x, FLOOR_Y + EYE, z];
  const [dx, dy, dz] = [computer.center[0] - x, computer.center[1] - origin[1], computer.center[2] - z];
  const distance = Math.hypot(dx, dy, dz);
  return raycastColliders(world, origin, [dx / distance, dy / distance, dz / distance], distance) >= distance;
}

/**
 * The computer E would use for a player at (x, z): in reach of its seat, seen from the front and not behind a wall. Of
 * several, the near one the camera looks at wins. `cameraYaw` is the follow camera's: it looks along (-sin, -cos).
 */
export function findComputer(computers: readonly Computer[], world: CollisionWorld, x: number, z: number, cameraYaw: number, currentId: string | null): Computer | null {
  let best: Computer | null = null;
  let bestScore = Infinity;
  for (const computer of computers) {
    const current = computer.id === currentId;
    const distance = Math.hypot(x - computer.seat[0], z - computer.seat[1]);
    if (distance > computer.radius + (current ? 0.25 : 0)) continue;
    const [dx, dz] = [computer.center[0] - x, computer.center[2] - z];
    if (dx * computer.normal[0] + dz * computer.normal[2] > -0.1) continue; // beside or behind the glass
    const facing = (-dx * Math.sin(cameraYaw) - dz * Math.cos(cameraYaw)) / Math.hypot(dx, dz);
    const score = distance + FACING_WEIGHT * (1 - facing) - (current ? STICKY : 0);
    if (score < bestScore && isInSight(computer, world, x, z)) {
      best = computer;
      bestScore = score;
    }
  }
  return best;
}

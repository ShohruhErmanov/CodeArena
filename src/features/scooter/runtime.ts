import type { CylinderCollider } from "@/features/character/physics/collision";
import { SPAWN } from "@/features/character/runtime";
import { FRONT, REACH, REAR } from "./config/scooter";
import { KickFoot } from "./kickFoot";
import type { RideState } from "./physics";

/** parked → approach (walking to its side) → mounting → riding → dismounting → parked. */
export type ScooterPhase = "parked" | "approach" | "mounting" | "riding" | "dismounting";

interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface ScooterRuntime {
  phase: ScooterPhase;
  /** Seconds in this phase. */
  time: number;
  ride: RideState;
  y: number;
  /** Nose up or down with the ground, radians. */
  pitch: number;
  /** Turn of the wheels, radians. */
  spin: number;
  /** 0 folded … 1 standing on it. */
  stand: number;
  foot: KickFoot;
  /** The rider asked to get off: it brakes by itself first. */
  stopping: boolean;
  /** Pressed E beside it. */
  requested: boolean;
  /** Just got off: another prompt within reach (a door) goes first until the player has walked away. */
  justLeft: boolean;
}

/** Right of the player and a step ahead: in view on a phone held upright too, with its left side to them. */
export function inFrontOf(player: { x: number; z: number; yaw: number }): { x: number; z: number; yaw: number } {
  const [sin, cos, right, ahead] = [Math.sin(player.yaw), Math.cos(player.yaw), 0.8, 1.35];
  return { x: player.x - right * cos + ahead * sin, z: player.z + right * sin + ahead * cos, yaw: player.yaw };
}

/** Beside the place where players enter the city (character/runtime.ts SPAWN), its left side to them, ready to get on. */
export const HOME: Pose = { ...inFrontOf(SPAWN), y: 0 };

export const scooter: ScooterRuntime = {
  phase: "parked",
  time: 0,
  ride: { x: HOME.x, z: HOME.z, yaw: HOME.yaw, speed: 0, steer: 0, lean: 0, accel: 0 },
  y: HOME.y,
  pitch: 0,
  spin: 0,
  stand: 1,
  foot: new KickFoot(),
  stopping: false,
  requested: false,
  justLeft: false,
};

/** The scooter system owns the player's body. */
export const onScooter = (): boolean => scooter.phase !== "parked";

const colliders: CylinderCollider[] = [REAR, 0, FRONT].map((_, i) => ({ kind: "cylinder", id: `scooter-${i}`, x: 0, z: 0, radius: 0.1, height: 1, seeThrough: true, moves: true }));

/** Solid only while parked. The same objects in every collision world, moved in place. */
export function scooterColliders(): readonly CylinderCollider[] {
  syncColliders();
  return colliders;
}

export function syncColliders(): void {
  [REAR, 0, FRONT].forEach((along, i) => {
    const c = colliders[i]!;
    [c.x, c.z] = toWorld(0, along);
    c.passable = scooter.phase !== "parked";
  });
}

/** Ground positions between the scooter's frame and the world. */
export function toWorld(x: number, z: number): [number, number] {
  const { ride } = scooter;
  const [sin, cos] = [Math.sin(ride.yaw), Math.cos(ride.yaw)];
  return [ride.x + x * cos + z * sin, ride.z - x * sin + z * cos];
}

export function toLocal(x: number, z: number): [number, number] {
  const { ride } = scooter;
  const [sin, cos, dx, dz] = [Math.sin(ride.yaw), Math.cos(ride.yaw), x - ride.x, z - ride.z];
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

export function parkScooter(at: { x: number; z: number; yaw: number }, y: number): void {
  Object.assign(scooter.ride, { x: at.x, z: at.z, yaw: at.yaw, speed: 0, steer: 0, lean: 0, accel: 0 });
  Object.assign(scooter, { phase: "parked", time: 0, y, pitch: 0, stand: 1, stopping: false, requested: false, justLeft: false });
  syncColliders();
}

/**
 * Whether E beside the scooter means the scooter. Of a door or a person that is also in reach (`other`, the place where one
 * stands for it), the nearer one goes first. Who has just got off at a door wants to go in, so the door goes first until
 * they have walked away once.
 */
export function scooterInReach(x: number, z: number, other: readonly [number, number] | null): boolean {
  if (scooter.phase !== "parked") return false;
  const distance = Math.hypot(x - scooter.ride.x, z - scooter.ride.z);
  if (distance > REACH + 0.5) scooter.justLeft = false;
  if (distance >= REACH) return false;
  return !other || (!scooter.justLeft && distance <= Math.hypot(x - other[0], z - other[1]));
}

export function requestScooter(): void {
  scooter.requested = true;
}

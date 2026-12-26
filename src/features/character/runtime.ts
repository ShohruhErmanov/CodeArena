import type { AvatarClip } from "@/features/avatar/types/avatar";
import type { DriverPoseFrame } from "@/features/vehicles/avatar/driverPose";
import { resolveCircle, type CollisionWorld } from "./physics/collision";
import type { CharacterState } from "./controllers/characterController";
import { PerspectiveCamera, type Camera } from "three";

/**
 * Per-frame values live here, not in React or Zustand state: the simulation
 * mutates them inside useFrame and the scene graph reads them through refs.
 * UI that needs them (district, nearby building) gets low-frequency events
 * from the stores instead.
 */
export interface CharacterRuntime {
  character: CharacterState;
  /** Follow-camera orbit angles (radians): yaw 0 puts the camera on the +Z side of the player. */
  cameraYaw: number;
  cameraPitch: number;
  /** Current, collision-adjusted camera distance. */
  cameraDistance: number;
  /** Canvas the follow camera last drew to. */
  cameraCanvas: HTMLCanvasElement | null;
  /** Clip currently shown (diagnostics and tests). */
  clip: AvatarClip;
  /** Procedural driver posture while getting into, sitting in or getting out of a car; null on foot. */
  vehiclePose?: DriverPoseFrame | null;
}

/** Spawn on the plaza, south of the tower and outside its door prompt, facing it (-Z). */
export const SPAWN = { x: 0, z: 23, yaw: Math.PI } as const;

/** Height of the avatar's head above its feet, for the camera fade (the player character's measured head centre). */
export const HEAD_HEIGHT = 1.7;

/** Mutators for the runtime (kept here so components never assign to props). */
export function recordClip(runtime: CharacterRuntime, clip: AvatarClip): void {
  runtime.clip = clip;
}

export function recordVehiclePose(runtime: CharacterRuntime, pose: DriverPoseFrame | null): void {
  runtime.vehiclePose = pose;
}

/** Longest step back in one frame, metres: a shove is never a jump. */
const STEP_BACK = 0.08;

/** Somebody was bumped into: the player loses speed, and steps back from a body that cannot make room. Empties `shove`. */
export function shovePlayer({ character: c }: CharacterRuntime, shove: { vx: number; vz: number; x: number; z: number }, world: CollisionWorld): void {
  c.vx += shove.vx;
  c.vz += shove.vz;
  const length = Math.hypot(shove.x, shove.z);
  if (length > 1e-4 && c.grounded) {
    const share = Math.min(1, STEP_BACK / length);
    const free = resolveCircle(world, c.x + shove.x * share, c.z + shove.z * share, 0.35, c.y, 0.4);
    c.x = free.x;
    c.z = free.z;
  }
  shove.vx = shove.vz = shove.x = shove.z = 0;
}

export function orbitCamera(runtime: CharacterRuntime, deltaYaw: number, deltaPitch: number, clampPitch: (pitch: number) => number): void {
  runtime.cameraYaw += deltaYaw;
  runtime.cameraPitch = clampPitch(runtime.cameraPitch + deltaPitch);
}

/** Says whether the follow camera moved to another canvas, as it does when a graphics change replaces the canvas. */
export function recordCameraCanvas(runtime: CharacterRuntime, canvas: HTMLCanvasElement): boolean {
  const replaced = runtime.cameraCanvas !== null && runtime.cameraCanvas !== canvas;
  runtime.cameraCanvas = canvas;
  return replaced;
}

/** Indoors walls come close to the camera; in the city a larger value keeps the depth buffer precise. */
export function setCameraNear(camera: Camera, near: number): void {
  if (!(camera instanceof PerspectiveCamera) || camera.near === near) return;
  camera.near = near;
  camera.updateProjectionMatrix();
}

export function recordCameraDistance(runtime: CharacterRuntime, distance: number): void {
  runtime.cameraDistance = distance;
}

import { groundHeightAt, raycastColliders, type CollisionWorld } from "../physics/collision";

export interface FollowCameraConfig {
  /** Height of the look-at pivot above the character's feet. */
  pivotHeight: number;
  minDistance: number;
  maxDistance: number;
  minPitch: number;
  maxPitch: number;
  /** Gap kept between the camera and any obstacle or the ground. */
  clearance: number;
  /** Part of the clearance that also counts sideways, so a view along a wall does not cut into it. Less than the body's radius. */
  padding?: number;
}

export const DEFAULT_FOLLOW_CAMERA: FollowCameraConfig = {
  pivotHeight: 1.65, // just under the player character's eyes (1.72 m)
  minDistance: 1.2,
  maxDistance: 12,
  minPitch: -0.15,
  maxPitch: 1.15,
  clearance: 0.35,
  padding: 0.2,
};

/** Indoors the camera may come this close to the player: closer than the body can come to a wall, so it never passes one. */
const INDOOR_MIN = 0.3;
const INDOOR_MARGIN = 0.15;

export interface FollowCameraResult {
  position: [number, number, number];
  target: [number, number, number];
  /** Distance after collision; less than requested when something is in the way. */
  distance: number;
  obstructed: boolean;
}

export function clampPitch(pitch: number, config: FollowCameraConfig = DEFAULT_FOLLOW_CAMERA): number {
  return Math.min(config.maxPitch, Math.max(config.minPitch, pitch));
}

export function clampDistance(distance: number, config: FollowCameraConfig = DEFAULT_FOLLOW_CAMERA): number {
  return Math.min(config.maxDistance, Math.max(config.minDistance, distance));
}

/**
 * Where the third-person camera wants to be: on a sphere around a pivot above
 * the character, pulled in front of buildings (ray test) and kept above the ground.
 */
export function computeFollowCamera(
  feet: readonly [number, number, number],
  yaw: number,
  pitch: number,
  distance: number,
  world: CollisionWorld,
  config: FollowCameraConfig = DEFAULT_FOLLOW_CAMERA,
): FollowCameraResult {
  const p = clampPitch(pitch, config);
  const d = Math.min(clampDistance(distance, config), world.indoor?.cameraReach ?? Infinity);
  const target: [number, number, number] = [feet[0], feet[1] + config.pivotHeight, feet[2]];
  const dir: [number, number, number] = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)];

  const padding = world.indoor ? 0 : (config.padding ?? 0);
  const clearance = config.clearance - padding;
  const hit = raycastColliders(world, target, dir, d + clearance, padding);
  const obstructed = hit < d + clearance;
  const effective = obstructed ? Math.max(world.indoor ? INDOOR_MIN : 0.6, hit - clearance) : d;

  const position: [number, number, number] = [
    target[0] + dir[0] * effective,
    target[1] + dir[1] * effective,
    target[2] + dir[2] * effective,
  ];
  const floor = groundHeightAt(world, position[0], position[2], target[1]) + config.clearance;
  if (position[1] < floor) position[1] = floor;
  if (world.indoor) {
    // A ray along a wall ends right at it: keep the lens itself off the walls and the ceiling.
    const { minX, maxX, minZ, maxZ } = world.bounds;
    position[0] = Math.min(maxX - INDOOR_MARGIN, Math.max(minX + INDOOR_MARGIN, position[0]));
    position[2] = Math.min(maxZ - INDOOR_MARGIN, Math.max(minZ + INDOOR_MARGIN, position[2]));
    position[1] = Math.min(world.indoor.ceiling - INDOOR_MARGIN, position[1]);
  }

  return { position, target, distance: effective, obstructed };
}

/** Frame-rate independent exponential smoothing factor. */
export function dampFactor(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

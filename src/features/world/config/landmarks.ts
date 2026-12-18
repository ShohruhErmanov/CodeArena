import type { Building } from "./buildings";

/** Same values as QualityTier in quality.ts; spelled out because tests/assets compiles without the app's aliases. */
type Tier = "low" | "medium" | "high";

/** Up to this many metres from its walls a building is drawn in detail; beyond it, as part of the skyline model. */
const DETAIL_REACH: Record<Tier, number> = { low: 45, medium: 70, high: 110 };
/** A building that is already detailed stays so a little longer, so a camera on the line does not flicker. */
const HOLD = 5;

type Point = { readonly x: number; readonly y: number; readonly z: number };

/** Distance from a point to the box a building fills, metres. */
export function distanceToBuilding(building: Building, { x, y, z }: Point): number {
  const dx = Math.max(0, Math.abs(x - building.center[0]) - building.size[0] / 2);
  const dz = Math.max(0, Math.abs(z - building.center[1]) - building.size[1] / 2);
  return Math.hypot(dx, Math.max(0, y - building.height), dz);
}

export function showsDetail(building: Building, camera: Point, tier: Tier, wasDetailed: boolean): boolean {
  return distanceToBuilding(building, camera) < DETAIL_REACH[tier] + (wasDetailed ? HOLD : 0);
}

/** Node of a building in the skyline model. */
export const skylineNode = (building: Building) => `${building.id}_Far`;

import { collidersIn, groundHeightAt, resolveCircle, terrainAt, type CollisionWorld } from "@/features/character/physics/collision";
import { surfaceAt } from "@/features/world/config/streets";
import { dealershipSites } from "@/features/world/openworld/dealerships/site";
import { inOldCity, surfaceKindAt } from "@/features/world/openworld/terrain";
import type { VehicleSpec } from "./config/vehicles";
import { footprint } from "./physics/vehiclePhysics";

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

/** A parking place of a dealership is taken when the player is about this near, metres. */
const BAY_REACH = 60;
const ROAD_REACH = 140;
/** Kept free between the car and the player, metres. */
const APART = 3.2;
const STEP_UP = 0.05;

const onRoad = (x: number, z: number) => (inOldCity(x, z) ? surfaceAt(x, z) : surfaceKindAt(x, z)) === "road";

/** Nothing touches the car there, it stands level enough, and its driver can get in. */
export function isClear(world: CollisionWorld, spec: Pick<VehicleSpec, "length" | "width" | "doorside">, { x, z, yaw }: Spot, margin = 0.15): boolean {
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const { radius, offsets } = footprint(spec);
  const free = (px: number, pz: number, r: number) => {
    const ground = terrainAt(world, px, pz);
    if (groundHeightAt(world, px, pz) - ground > 0.15) return false;
    return !resolveCircle(world, px, pz, r, ground, STEP_UP).collided;
  };
  if (!offsets.every((o) => free(x + fx * o, z + fz * o, radius + margin))) return false;
  const [dx, , dz] = spec.doorside;
  return free(x + fz * dx + fx * dz, z - fx * dx + fz * dz, 0.35);
}

function isOnRoad({ length, width }: Pick<VehicleSpec, "length" | "width">, { x, z, yaw }: Spot): boolean {
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  for (const along of [-length / 2, 0, length / 2]) for (const across of [-width / 2, width / 2]) if (!onRoad(x + fx * along + fz * across, z + fz * along - fx * across)) return false;
  return true;
}

/** Room to the kerb at the car's left or right side, metres. */
function toKerb(x: number, z: number, yaw: number, side: number): number {
  const [sx, sz] = [Math.cos(yaw) * side, -Math.sin(yaw) * side];
  let d = 0;
  while (d < 14 && onRoad(x + sx * d, z + sz * d)) d += 0.4;
  return d;
}

/** The direction in which the road goes on longest, both ways together. */
function roadHeading(x: number, z: number): number {
  let best = 0;
  let longest = -1;
  for (let i = 0; i < 12; i += 1) {
    const yaw = (i * Math.PI) / 12;
    const [sx, sz] = [Math.sin(yaw), Math.cos(yaw)];
    let reach = 0;
    for (const way of [-1, 1]) for (let d = 1; d <= 24 && onRoad(x + sx * d * way, z + sz * d * way); d += 1) reach += 1;
    if (reach > longest) [best, longest] = [yaw, reach];
  }
  return best;
}

/**
 * Where a car can be handed over: a free parking place of the dealership the player is at, else beside the kerb of the
 * nearest road; never on a pavement, in a building or in another car. The world always has a free place at a dealership.
 */
export function findSpawn(world: CollisionWorld, spec: Pick<VehicleSpec, "length" | "width" | "doorside">, player: { x: number; z: number }): Spot | null {
  const away = (s: Spot) => Math.hypot(s.x - player.x, s.z - player.z);
  const bays = dealershipSites()
    .flatMap((site) => site.free)
    .filter((s) => away(s) > APART)
    .sort((a, b) => away(a) - away(b));
  const near = bays.find((s) => away(s) < BAY_REACH && isClear(world, spec, s));
  if (near) return near;
  for (let ring = 6; ring <= ROAD_REACH; ring += 3) {
    const turns = Math.ceil((ring * Math.PI * 2) / 4);
    for (let i = 0; i < turns; i += 1) {
      const angle = (i / turns) * Math.PI * 2;
      const [x, z] = [player.x + Math.sin(angle) * ring, player.z + Math.cos(angle) * ring];
      if (!onRoad(x, z) || collidersIn(world, x - 1, x + 1, z - 1, z + 1).length > 40) continue;
      const heading = roadHeading(x, z);
      // Traffic keeps to the right: the kerb is on the car's right, which is -X of the car.
      for (const yaw of [heading, heading + Math.PI]) {
        const shift = toKerb(x, z, yaw, -1) - spec.width / 2 - 0.6;
        const spot = { x: x - Math.cos(yaw) * shift, z: z + Math.sin(yaw) * shift, yaw };
        if (shift > -0.5 && shift < 8 && away(spot) > APART && isOnRoad(spec, spot) && isClear(world, spec, spot)) return spot;
      }
    }
  }
  return bays.find((s) => isClear(world, spec, s)) ?? null;
}

import type { Collider } from "@/features/character/physics/collision";
import { POOLS, surfaceAt } from "@/features/world/config/streets";
import { buildOpenWorld } from "@/features/world/config/worldLayout";
import { outside, inOldCity, surfaceKindAt, waterAt } from "@/features/world/openworld/terrain";
import { PERIMETER } from "@/features/world/openworld/plan";

/** Where somebody on foot can stand: dry land without anything solid, bridges included. */
export interface Footing {
  /** `room`: metres to keep from solid things. */
  free: (x: number, z: number, room?: number) => boolean;
  /** Inside a building or anything else as large, where not even a way around within a step helps. */
  walled: (x: number, z: number) => boolean;
  /** On a carriageway: passable, but not without need. */
  road: (x: number, z: number) => boolean;
}

const CELL = 8;
/** Higher than a step, lower than a lintel: what stops a body. */
const STEP = 0.35;
const HEAD = 1.8;
/** Lamps, benches and trees are walked around; a route may touch them. */
const FURNITURE = 1.6;

function gap(c: Collider, x: number, z: number): number {
  if (c.kind === "cylinder") return Math.hypot(x - c.x, z - c.z) - c.radius;
  if (c.kind === "box") return Math.hypot(Math.max(0, c.minX - x, x - c.maxX), Math.max(0, c.minZ - z, z - c.maxZ));
  const [dx, dz] = [c.bx - c.ax, c.bz - c.az];
  const t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - c.ax - dx * t, z - c.az - dz * t) - c.radius;
}
function extent(c: Collider) {
  if (c.kind === "box") return c;
  if (c.kind === "cylinder") return { minX: c.x - c.radius, maxX: c.x + c.radius, minZ: c.z - c.radius, maxZ: c.z + c.radius };
  return { minX: Math.min(c.ax, c.bx) - c.radius, maxX: Math.max(c.ax, c.bx) + c.radius, minZ: Math.min(c.az, c.bz) - c.radius, maxZ: Math.max(c.az, c.bz) + c.radius };
}
const isLarge = (c: Collider) => {
  if (c.kind === "segment") return true;
  const e = extent(c);
  return Math.max(e.maxX - e.minX, e.maxZ - e.minZ) > FURNITURE;
};

export function buildFooting(): Footing {
  // Against the full skyline, so that routes are the same on every quality tier. Parked cars move, so they do not count.
  const { colliders, terrain } = buildOpenWorld(Infinity);
  const cells = new Map<number, Collider[]>();
  const key = (cx: number, cz: number) => cx * 4096 + cz;
  for (const c of colliders) {
    if (c.passable || (c.kind === "cylinder" && c.moves) || c.id.startsWith("vehicle-")) continue;
    const e = extent(c);
    for (let cx = Math.floor((e.minX - 1) / CELL); cx <= Math.floor((e.maxX + 1) / CELL); cx += 1) {
      for (let cz = Math.floor((e.minZ - 1) / CELL); cz <= Math.floor((e.maxZ + 1) / CELL); cz += 1) {
        const list = cells.get(key(cx, cz));
        if (list) list.push(c);
        else cells.set(key(cx, cz), [c]);
      }
    }
  }
  const at = (x: number, z: number) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
  /** From the feet up: the barrier of a shore does not stop who is on the bridge above it. */
  const stops = (c: Collider, x: number, z: number) => {
    const feet = terrain?.(x, z) ?? 0;
    return c.height > feet + STEP && (c.minY ?? -Infinity) < feet + HEAD;
  };
  const wet = (x: number, z: number) =>
    inOldCity(x, z)
      ? POOLS.some((p) => x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ)
      : outside(PERIMETER, x, z) > 0 || (waterAt(x, z) !== null && surfaceKindAt(x, z) === null);
  return {
    free: (x, z, room = 0.55) => !wet(x, z) && at(x, z).every((c) => gap(c, x, z) > room || !stops(c, x, z)),
    road: (x, z) => (inOldCity(x, z) ? surfaceAt(x, z) : surfaceKindAt(x, z)) === "road",
    walled: (x, z) => wet(x, z) || at(x, z).some((c) => isLarge(c) && gap(c, x, z) < 0.2 && stops(c, x, z)),
  };
}

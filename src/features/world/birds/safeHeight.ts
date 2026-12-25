import { LESSON_PLOTS } from "@/features/frontend-city/config/layout";
import { BACKEND_ROOFS, footprintOf } from "../config/backendDistrict";
import { BUILDINGS } from "../config/buildings";
import { cityBlocksFor } from "../config/worldLayout";
import { openLayout } from "../openworld/layout";
import { baseHeight, inOldCity } from "../openworld/terrain";

/** Metres. */
export const SAFE_HEIGHT = {
  /** Over open ground: above trees, lamps, and the highest point the walking camera can reach. */
  min: 16,
  /** Kept above a roof, and to every side of it before the way down begins. */
  clearance: 4,
  /** How fast the safe height falls away from a roof, metres per metre: gentle enough to fly along. */
  slope: 0.35,
} as const;

const CELL = 3;
/** The whole world with the slopes around it. */
const ORIGIN = -546;
const SIZE = 384;

interface Roof {
  x: number;
  z: number;
  halfWidth: number;
  halfDepth: number;
  height: number;
}

/** Every roof of the full skyline, so one map is right for all quality tiers. Birds fly around the Developer Tower instead. */
function roofs(): Roof[] {
  return [
    ...BUILDINGS.filter((b) => b.id !== "developer-tower").map((b) => ({ x: b.center[0], z: b.center[1], halfWidth: b.size[0] / 2, halfDepth: b.size[1] / 2, height: b.height })),
    ...cityBlocksFor(Infinity).map((b) => ({ x: b.x, z: b.z, halfWidth: b.width / 2, halfDepth: b.depth / 2, height: b.height })),
    // The FRONTEND lesson buildings (up to about 18 m in the JavaScript lane). Their fronts face the lanes (±x).
    ...LESSON_PLOTS.map((p) => ({ x: p.x, z: p.z, halfWidth: p.depth / 2, halfDepth: p.width / 2, height: p.height })),
    ...BACKEND_ROOFS.map((r) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, halfWidth: (r.maxX - r.minX) / 2, halfDepth: (r.maxZ - r.minZ) / 2, height: r.height })),
    ...openLayout().blocks.map((b) => ({ x: b.x, z: b.z, halfWidth: b.width / 2, halfDepth: b.depth / 2, height: b.y + b.height })),
    ...openLayout().towers.map((t) => ({ x: t.x, z: t.z, halfWidth: footprintOf(t)[0] / 2, halfDepth: footprintOf(t)[1] / 2, height: t.y + t.height })),
  ];
}

let all: readonly Roof[] | null = null;
/** Worked out square by square, where a bird comes: the world is large and most of it is never asked for. */
const map = new Float32Array(SIZE * SIZE).fill(NaN);

function cellAt(row: number, column: number): number {
  const index = row * SIZE + column;
  const known = map[index]!;
  if (!Number.isNaN(known)) return known;
  const [x, z] = [column * CELL + ORIGIN, row * CELL + ORIGIN];
  let height = (inOldCity(x, z) ? 0 : baseHeight(x, z)) + SAFE_HEIGHT.min;
  for (const roof of (all ??= roofs())) {
    const away = Math.hypot(Math.max(0, Math.abs(x - roof.x) - roof.halfWidth), Math.max(0, Math.abs(z - roof.z) - roof.halfDepth));
    height = Math.max(height, roof.height + SAFE_HEIGHT.clearance - SAFE_HEIGHT.slope * Math.max(0, away - SAFE_HEIGHT.clearance));
  }
  // Read back: the map is less exact than the sum, and the same place must always give the same height.
  map[index] = height;
  return map[index]!;
}

/** Lowest height at which a bird may pass over (x, z). Changes gradually, so following it never looks like a jump. */
export function safeHeightAt(x: number, z: number): number {
  const column = Math.min(SIZE - 1.001, Math.max(0, (x - ORIGIN) / CELL));
  const row = Math.min(SIZE - 1.001, Math.max(0, (z - ORIGIN) / CELL));
  const c = Math.floor(column);
  const r = Math.floor(row);
  const near = cellAt(r, c) + (cellAt(r, c + 1) - cellAt(r, c)) * (column - c);
  const far = cellAt(r + 1, c) + (cellAt(r + 1, c + 1) - cellAt(r + 1, c)) * (column - c);
  return near + (far - near) * (row - r);
}

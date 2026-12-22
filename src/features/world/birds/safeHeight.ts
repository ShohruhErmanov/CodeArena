<<<<<<< HEAD
import { BACKEND_ROOFS } from "../config/backendDistrict";
=======
import { LESSON_PLOTS } from "@/features/frontend-city/config/layout";
>>>>>>> origin/main
import { BUILDINGS } from "../config/buildings";
import { cityBlocksFor } from "../config/worldLayout";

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
const HALF_EXTENT = 150;
const SIZE = (HALF_EXTENT * 2) / CELL + 1;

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
<<<<<<< HEAD
    ...BACKEND_ROOFS.map((r) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2, halfWidth: (r.maxX - r.minX) / 2, halfDepth: (r.maxZ - r.minZ) / 2, height: r.height })),
=======
    // The FRONTEND lesson buildings (up to about 18 m in the JavaScript lane). Their fronts face the lanes (±x).
    ...LESSON_PLOTS.map((p) => ({ x: p.x, z: p.z, halfWidth: p.depth / 2, halfDepth: p.width / 2, height: p.height })),
>>>>>>> origin/main
  ];
}

function buildMap(): Float32Array {
  const map = new Float32Array(SIZE * SIZE);
  const all = roofs();
  for (let row = 0; row < SIZE; row += 1) {
    for (let column = 0; column < SIZE; column += 1) {
      const x = column * CELL - HALF_EXTENT;
      const z = row * CELL - HALF_EXTENT;
      let height: number = SAFE_HEIGHT.min;
      for (const roof of all) {
        const away = Math.hypot(Math.max(0, Math.abs(x - roof.x) - roof.halfWidth), Math.max(0, Math.abs(z - roof.z) - roof.halfDepth));
        height = Math.max(height, roof.height + SAFE_HEIGHT.clearance - SAFE_HEIGHT.slope * Math.max(0, away - SAFE_HEIGHT.clearance));
      }
      map[row * SIZE + column] = height;
    }
  }
  return map;
}

let cached: Float32Array | null = null;

/** Lowest height at which a bird may pass over (x, z). Changes gradually, so following it never looks like a jump. */
export function safeHeightAt(x: number, z: number): number {
  const map = (cached ??= buildMap());
  const column = Math.min(SIZE - 1.001, Math.max(0, (x + HALF_EXTENT) / CELL));
  const row = Math.min(SIZE - 1.001, Math.max(0, (z + HALF_EXTENT) / CELL));
  const c = Math.floor(column);
  const r = Math.floor(row);
  const at = (dr: number, dc: number) => map[(r + dr) * SIZE + c + dc] ?? SAFE_HEIGHT.min;
  const near = at(0, 0) + (at(0, 1) - at(0, 0)) * (column - c);
  const far = at(1, 0) + (at(1, 1) - at(1, 0)) * (column - c);
  return near + (far - near) * (row - r);
}

import { CITY_EDGE, ROUNDABOUTS } from "@/features/world/openworld/plan";
import { RING } from "@/features/world/config/streets";
import { CITY_LIMIT, KMH, roadLines, type RoadLine } from "./cityRoads";

/** Limit of a road at a place, m/s: inside the old city never more than its own. */
export const limitOf = (line: RoadLine, x: number, z: number): number => (Math.max(Math.abs(x), Math.abs(z)) < CITY_EDGE ? Math.min(line.limit, CITY_LIMIT) : line.limit);

const CIRCULAR = 30 * KMH;
/** Beside the kerb one is still on the road, metres. */
const MARGIN = 1.5;

/** The speed limit where a car is, km/h, or null away from the roads. For the player's dashboard; the traffic has it in its lanes. */
export function speedLimitAt(x: number, z: number): number | null {
  if (Math.hypot(x, z) < RING.road + MARGIN) return Math.hypot(x, z) > RING.apron - MARGIN ? Math.round(CIRCULAR / KMH) : null;
  for (const r of ROUNDABOUTS) if (Math.hypot(x - r.x, z - r.z) < r.road + MARGIN) return Math.round(CIRCULAR / KMH);
  let best: number | null = null;
  for (const line of roadLines()) {
    const { points } = line.path;
    let near = Infinity;
    for (let i = 1; i < points.length; i += 1) {
      const [ax, az] = points[i - 1]!;
      const [bx, bz] = points[i]!;
      const [dx, dz] = [bx - ax, bz - az];
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      const d = (ax + dx * u - x) ** 2 + (az + dz * u - z) ** 2;
      if (d < near) near = d;
    }
    if (near > 400 || Math.sqrt(near) > line.half(x, z).road + MARGIN) continue;
    // Where two roads meet, the faster one goes through.
    best = Math.max(best ?? 0, limitOf(line, x, z));
  }
  return best === null ? null : Math.round(best / KMH);
}

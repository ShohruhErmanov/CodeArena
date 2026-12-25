import { samples, type XZ } from "./graph";

const STEP = 0.8;
/** A bus shelter is passed on the side with less way; further out it is no longer the same pavement. */
const SIDES = [1, -1, 1.8, -1.8, 2.6, -2.6, 3.4, -3.4, 4.2, -4.2] as const;

/** The same way, led around things that stand on it (shelters, signs); null when something wider blocks it. */
export function around(points: readonly XZ[], blocked: (x: number, z: number) => boolean): readonly XZ[] | null {
  const line = samples(points, STEP);
  const hit = line.map(([x, z]) => blocked(x, z));
  if (!hit.includes(true)) return points;
  // The bend begins a step before the thing and ends a step after it, so that it does not cut its corners.
  const bad = hit.map((h, i) => h || (i > 0 && i < hit.length - 1 && (hit[i - 1]! || hit[i + 1]!)));
  const out: XZ[] = [];
  for (let i = 0; i < line.length; i += 1) {
    if (!bad[i]) {
      out.push(line[i]!);
      continue;
    }
    let end = i;
    while (end + 1 < line.length && (bad[end + 1] || bad[end + 2])) end += 1;
    // The way starts and ends at crossroads others use too: those points cannot move.
    if (i === 0 || end === line.length - 1) return null;
    const [a, b] = [out.pop()!, line[end + 1]!];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, nz] = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length];
    const bend = SIDES.map((o): XZ[] => [a, ...line.slice(i, end + 1).map(([x, z]): XZ => [x + nx * o, z + nz * o]), b]).find((way) => samples(way, 0.2).every(([x, z]) => !blocked(x, z)));
    if (!bend) return null;
    out.push(...bend.slice(0, -1));
    i = end;
  }
  return out;
}

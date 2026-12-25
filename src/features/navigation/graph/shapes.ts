import { measure, sliceLine, type XZ } from "./graph";

/** A line beside another one, `offset` metres to the left of its direction; the distance may change along the way. */
export function beside(points: readonly XZ[], offset: (x: number, z: number) => number, closed = false): XZ[] {
  return points.map(([x, z], i) => {
    const before = points[i - 1] ?? (closed ? points.at(-1)! : null);
    const after = points[i + 1] ?? (closed ? points[0]! : null);
    const unit = (a: XZ, b: XZ): XZ => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
    const u = before ? unit(before, [x, z]) : unit([x, z], after!);
    const v = after ? unit([x, z], after) : u;
    const m = Math.hypot(u[0] + v[0], u[1] + v[1]) || 1;
    const [mx, mz] = [(u[0] + v[0]) / m, (u[1] + v[1]) / m];
    // Lengthened in bends, so that the line keeps its distance.
    const o = offset(x, z) / Math.max(0.5, mx * u[0] + mz * u[1]);
    return [x + mz * o, z - mx * o];
  });
}

/** Points on a circle from angle `from` to `to` (0 = east, a quarter = south), a point every two metres. */
export function arc(x: number, z: number, radius: number, from: number, to: number): XZ[] {
  const count = Math.max(6, Math.ceil((Math.abs(to - from) * radius) / 2));
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / count;
    return [x + Math.cos(a) * radius, z + Math.sin(a) * radius];
  });
}
export const circle = (x: number, z: number, radius: number): XZ[] => arc(x, z, radius, 0, -Math.PI * 2).slice(0, -1);

export interface Disc {
  x: number;
  z: number;
  radius: number;
}

/** The parts of a line outside all discs. Each part ends exactly on the circle. */
export function outsideOf(points: readonly XZ[], closed: boolean, discs: readonly Disc[]): { points: readonly XZ[]; closed: boolean }[] {
  const line = closed ? [...points, points[0]!] : points;
  const along = measure(line);
  const total = along.at(-1)!;
  const holes: [number, number][] = [];
  for (const d of discs) {
    let entry: number | null = null;
    for (let i = 1; i < line.length; i += 1) {
      const [a, b] = [line[i - 1]!, line[i]!];
      const [ux, uz] = [b[0] - a[0], b[1] - a[1]];
      const [fx, fz] = [a[0] - d.x, a[1] - d.z];
      const [qa, qb, qc] = [ux * ux + uz * uz, 2 * (fx * ux + fz * uz), fx * fx + fz * fz - d.radius ** 2];
      if (qa < 1e-9) continue;
      if (i === 1 && qc < 0) entry = 0;
      const root = qb * qb - 4 * qa * qc;
      if (root <= 0) continue;
      for (const sign of [-1, 1]) {
        const t = (-qb + sign * Math.sqrt(root)) / (2 * qa);
        if (t < 0 || t > 1) continue;
        const s = along[i - 1]! + t * (along[i]! - along[i - 1]!);
        if (sign < 0) entry = s;
        else if (entry !== null) {
          holes.push([entry, s]);
          entry = null;
        }
      }
    }
    if (entry !== null) holes.push([entry, total]);
  }
  if (holes.length === 0) return [{ points, closed }];
  holes.sort((a, b) => a[0] - b[0]);
  const parts: XZ[][] = [];
  let from = 0;
  for (const [a, b] of holes) {
    if (a > from + 0.01) parts.push(sliceLine(line, along, from, a));
    from = Math.max(from, b);
  }
  if (from < total - 0.01) parts.push(sliceLine(line, along, from, total));
  // A loop that was cut elsewhere still runs on through the point where it was written down to begin.
  if (closed && parts.length > 1 && holes[0]![0] > 0.01 && from < total - 0.01) parts.unshift([...parts.pop()!, ...parts.shift()!.slice(1)]);
  return parts.map((p) => ({ points: p, closed: false }));
}

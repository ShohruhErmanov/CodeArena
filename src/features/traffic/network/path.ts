import type { Pose } from "../types";

export type Point = readonly [number, number];

/** A line through points, addressed by the distance along it. */
export class Path {
  readonly length: number;
  /** Distance of each point from the beginning. */
  readonly at: Float64Array;
  readonly points: readonly Point[];
  private readonly yaws: Float64Array;

  constructor(points: readonly Point[]) {
    this.points = points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1]![0], p[1] - points[i - 1]![1]) > 1e-4);
    if (this.points.length < 2) throw new Error("A path needs two points");
    const count = this.points.length;
    this.at = new Float64Array(count);
    this.yaws = new Float64Array(count);
    for (let i = 1; i < count; i += 1) {
      const [a, b] = [this.points[i - 1]!, this.points[i]!];
      this.at[i] = this.at[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    for (let i = 0; i < count; i += 1) {
      const [a, b] = [this.points[Math.max(0, i - 1)]!, this.points[Math.min(count - 1, i + 1)]!];
      this.yaws[i] = Math.atan2(b[0] - a[0], b[1] - a[1]);
    }
    this.length = this.at[count - 1]!;
  }

  /** The piece that holds a distance: its first point. */
  private pieceAt(s: number): number {
    let low = 0;
    let high = this.at.length - 2;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.at[middle]! <= s) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  /** Place and heading at a distance; beyond the ends the line goes straight on. */
  pose(s: number, out: Pose = { x: 0, z: 0, yaw: 0 }): Pose {
    const i = this.pieceAt(s);
    const [a, b] = [this.points[i]!, this.points[i + 1]!];
    const t = (s - this.at[i]!) / (this.at[i + 1]! - this.at[i]!);
    out.x = a[0] + (b[0] - a[0]) * t;
    out.z = a[1] + (b[1] - a[1]) * t;
    const u = Math.max(0, Math.min(1, t));
    out.yaw = this.yaws[i]! + angleBetween(this.yaws[i]!, this.yaws[i + 1]!) * u;
    return out;
  }

  /** Change of heading per metre around a distance; positive to the left. */
  curvature(s: number, reach = 1): number {
    const [a, b] = [Math.max(0, s - reach), Math.min(this.length, s + reach)];
    return b - a < 1e-3 ? 0 : angleBetween(this.pose(a, first).yaw, this.pose(b, second).yaw) / (b - a);
  }

  /** The nearest point of the line: distance along it, and how far to its right (negative: left). */
  project(x: number, z: number, from = 0, to = this.length): { s: number; side: number; distance: number } {
    let best = { s: from, side: 0, distance: Infinity };
    for (let i = this.pieceAt(from); i < this.points.length - 1 && this.at[i]! <= to; i += 1) {
      const [a, b] = [this.points[i]!, this.points[i + 1]!];
      const length = this.at[i + 1]! - this.at[i]!;
      const [ux, uz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
      const t = Math.max(0, Math.min(length, (x - a[0]) * ux + (z - a[1]) * uz));
      const [dx, dz] = [x - a[0] - ux * t, z - a[1] - uz * t];
      const distance = Math.hypot(dx, dz);
      // The right of (ux, uz) is (-uz, ux).
      if (distance < best.distance) best = { s: this.at[i]! + t, side: -dx * uz + dz * ux, distance };
    }
    return best;
  }
}
const first: Pose = { x: 0, z: 0, yaw: 0 };
const second: Pose = { x: 0, z: 0, yaw: 0 };

/** Smallest turn from one heading to another, radians. */
export function angleBetween(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export const forward = (yaw: number): Point => [Math.sin(yaw), Math.cos(yaw)];
/** Unit vector to the right of a heading. */
export const right = (yaw: number): Point => [-Math.cos(yaw), Math.sin(yaw)];

/** A smooth curve that leaves one pose and arrives at another. `grip` are the lengths of the two handles, metres. */
export function bend(from: Pose, to: Pose, grip: readonly [number, number], step = 0.5): Point[] {
  const [fx, fz] = forward(from.yaw);
  const [tx, tz] = forward(to.yaw);
  const [x1, z1] = [from.x + fx * grip[0], from.z + fz * grip[0]];
  const [x2, z2] = [to.x - tx * grip[1], to.z - tz * grip[1]];
  const count = Math.max(6, Math.ceil((Math.hypot(to.x - from.x, to.z - from.z) * 1.2) / step));
  return Array.from({ length: count + 1 }, (_, i): Point => {
    const t = i / count;
    const u = 1 - t;
    const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [a * from.x + b * x1 + c * x2 + d * to.x, a * from.z + b * z1 + c * z2 + d * to.z];
  });
}

import type { ParkedObstacle } from "./parked";
import { reachOf, type TrafficVehicle, type VehicleShape } from "./vehicle";

/** Checks for tests: what must never happen in the traffic. */
export interface Box {
  x: number;
  z: number;
  yaw: number;
  front: number;
  rear: number;
  half: number;
}

export const boxOf = (v: TrafficVehicle, shrink = 0.08): Box => {
  const { front, rear } = reachOf(v.shape);
  return { x: v.pose.x, z: v.pose.z, yaw: v.pose.yaw, front: front - shrink, rear: rear - shrink, half: v.shape.width / 2 - shrink - 0.06 };
};

const cornersOf = (b: Box): [number, number][] =>
  [[b.front, b.half], [b.front, -b.half], [-b.rear, -b.half], [-b.rear, b.half]].map(([l, w]) => [b.x + Math.sin(b.yaw) * l! + Math.cos(b.yaw) * w!, b.z + Math.cos(b.yaw) * l! - Math.sin(b.yaw) * w!]);

/** Separating axes: whether two vehicles overlap. */
export function overlap(a: Box, b: Box): boolean {
  if (Math.hypot(a.x - b.x, a.z - b.z) > 9) return false;
  const [p, q] = [cornersOf(a), cornersOf(b)];
  return [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2].every((yaw) => {
    const on = (c: [number, number]) => c[0] * Math.sin(yaw) + c[1] * Math.cos(yaw);
    const [ps, qs] = [p.map(on), q.map(on)];
    return Math.max(...ps) > Math.min(...qs) && Math.max(...qs) > Math.min(...ps);
  });
}

export function hitsParked(b: Box, parked: readonly ParkedObstacle[]): string | null {
  for (const car of parked) {
    for (const c of car.circles) {
      const [dx, dz] = [c.x - b.x, c.z - b.z];
      const along = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw);
      const across = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw);
      const [ex, ez] = [Math.max(-b.rear - along, 0, along - b.front), Math.max(0, Math.abs(across) - b.half)];
      if (Math.hypot(ex, ez) < c.r) return car.id;
    }
  }
  return null;
}

export const TEST_SHAPES: readonly VehicleShape[] = [
  { id: "sedan", length: 4.48, width: 1.93, wheelbase: 2.62, overhang: 0.88 },
  { id: "van", length: 3.47, width: 1.62, wheelbase: 1.85, overhang: 0.55 },
  { id: "suv", length: 5.19, width: 2.2, wheelbase: 2.95, overhang: 0.95 },
];

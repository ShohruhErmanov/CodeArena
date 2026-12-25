import type { Vec3 } from "./vehicles";

/**
 * Where a car's lamps are, in the car frame. Written for the car's left side only: `mirrorLamps` adds the right one.
 * The points stand a few centimetres in front of the lens, so the glow is not swallowed by the glass.
 */
export interface LampSides {
  head: readonly Vec3[];
  tail: readonly Vec3[];
  /** The third brake lamp, on the centre line. */
  centreBrake?: Vec3;
  reverse: readonly Vec3[];
  turn: readonly Vec3[];
  cabin: Vec3;
}

export interface VehicleLamps {
  head: readonly Vec3[];
  tail: readonly Vec3[];
  brake: readonly Vec3[];
  reverse: readonly Vec3[];
  left: readonly Vec3[];
  right: readonly Vec3[];
  cabin: readonly Vec3[];
}

const other = ([x, y, z]: Vec3): Vec3 => [-x, y, z];
const both = (points: readonly Vec3[]): Vec3[] => [...points, ...points.map(other)];

export function mirrorLamps(sides: LampSides): VehicleLamps {
  return {
    head: both(sides.head),
    tail: both(sides.tail),
    brake: [...both(sides.tail), ...(sides.centreBrake ? [sides.centreBrake] : [])],
    reverse: both(sides.reverse),
    left: sides.turn,
    right: sides.turn.map(other),
    cabin: [sides.cabin],
  };
}

/**
 * Traffic of the city, shared types. World axes as everywhere: x east, z south, metres; a heading `yaw` faces
 * (sin yaw, 0, cos yaw). Traffic keeps to the right, as in Uzbekistan. Everything here is plain data: the simulation
 * knows nothing of React or three.js.
 */
export type LaneId = string;
export type JunctionId = string;
export type Turn = "left" | "right" | "straight";

export interface Pose {
  x: number;
  z: number;
  yaw: number;
}

/** Two paths of a junction that come too close: where on each of them, metres along the path. */
export interface Conflict {
  lane: LaneId;
  mine: readonly [number, number];
  theirs: readonly [number, number];
  /** origin: both start in the same lane; target: both end in the same lane; cross: they cross. */
  kind: "origin" | "target" | "cross";
}

/** Where a crossing lies on a lane, metres along it. */
export interface LaneCrossing {
  crossing: string;
  from: number;
  to: number;
}

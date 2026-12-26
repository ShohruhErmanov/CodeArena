import type { VehicleProfile } from "@/features/vehicles/config/profiles";
import type { Lane } from "../network/network";
import type { Pose } from "../types";
import type { DriverStyle } from "./driver";
import type { DrivingState, Hold } from "./state";

/** Size of a traffic model; the drawn models are in config/trafficVehicles.ts. */
export interface VehicleShape {
  id: string;
  length: number;
  width: number;
  wheelbase: number;
  /** Front bumper to front axle. */
  overhang: number;
  /** Engine, tyres and brakes of the real car; without one the reference tyre and any engine will do. */
  profile?: VehicleProfile;
}

/** One vehicle of the traffic. It is moved along lanes; the pose is worked out from where its two axles are. */
export interface TrafficVehicle {
  id: number;
  shape: VehicleShape;
  /** Index of the model and of its paint, for drawing. */
  model: number;
  paint: number;
  /** How this driver drives on a dry road, and on the road as it is. */
  nature: DriverStyle;
  driver: DriverStyle;
  /** Lane under the front bumper, and the bumper's place on it. */
  lane: Lane;
  s: number;
  /** Lanes behind, nearest first, and lanes ahead, next first. */
  trail: Lane[];
  route: Lane[];
  speed: number;
  accel: number;
  state: DrivingState;
  hold: Hold;
  /** Metres to the right of the lane's middle: at the front axle, the rear axle, and where the driver wants to be. */
  side: number;
  sideRear: number;
  sideWanted: number;
  pose: Pose;
  before: Pose;
  /** Metres driven, for the wheels; steering angle in radians, positive to the left. */
  travelled: number;
  steer: number;
  age: number;
  /** Seconds at a standstill, and how long the way through the next junction has been waited for. */
  still: number;
  waited: number;
  leaving: boolean;
  /** Stop line at which a yellow light has already decided for stopping. */
  refused: string | null;
  /** Distance to the vehicle in front and its number, for the state and the debug view. */
  leader: { id: number; gap: number } | null;
  /** Rights to drive through the present and the next junction. */
  permits: Permit[];
}

/** Permission to use a junction: the lanes through it, in the order they were given. */
export interface Permit {
  vehicle: TrafficVehicle;
  junction: string;
  order: number;
  lanes: Lane[];
  entered: boolean;
}

const scratch: Pose = { x: 0, z: 0, yaw: 0 };

/** Place on the vehicle's own path, `back` metres behind the front bumper (negative: ahead of it). */
export function pathPose(v: TrafficVehicle, back: number, out: Pose): Pose {
  let s = v.s - back;
  let lane = v.lane;
  for (let i = 0; s < 0 && i < v.trail.length; i += 1) {
    lane = v.trail[i]!;
    s += lane.path.length;
  }
  for (let i = 0; s > lane.path.length && i < v.route.length; i += 1) {
    s -= lane.path.length;
    lane = v.route[i]!;
  }
  return lane.path.pose(s, out);
}

/** Puts the body on its two axles. */
export function placeVehicle(v: TrafficVehicle): void {
  const { overhang, wheelbase } = v.shape;
  const at = (back: number, side: number): [number, number, number] => {
    const p = pathPose(v, back, scratch);
    return [p.x - Math.cos(p.yaw) * side, p.z + Math.sin(p.yaw) * side, p.yaw];
  };
  const [fx, fz, heading] = at(overhang, v.side);
  const [rx, rz] = at(overhang + wheelbase, v.sideRear);
  v.pose.yaw = Math.atan2(fx - rx, fz - rz);
  v.pose.x = (fx + rx) / 2;
  v.pose.z = (fz + rz) / 2;
  let turn = heading - v.pose.yaw;
  if (turn > Math.PI) turn -= Math.PI * 2;
  if (turn < -Math.PI) turn += Math.PI * 2;
  v.steer = Math.max(-0.6, Math.min(0.6, turn * 1.4));
}
/** From the middle between the axles (the pose) to the front and rear bumper. */
export const reachOf = (shape: VehicleShape) => ({ front: shape.wheelbase / 2 + shape.overhang, rear: shape.length - shape.wheelbase / 2 - shape.overhang });

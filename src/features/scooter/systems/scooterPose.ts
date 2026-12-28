import { Matrix4, Quaternion, Vector3, type Object3D } from "three";
import type { DriverPoseFrame, LimbGoal } from "@/features/vehicles/avatar/driverPose";
import { MODEL, type Point } from "../config/scooter";
import type { MoveFrame } from "../moves";

/** Where the ankle is above the sole, and the hand's measures: wrist to the middle of the palm, palm to the middle of the grip. */
const ANKLE = 0.1;
const PALM_REACH = 0.085;
const PALM_DEPTH = 0.04;

export interface Rider extends Omit<MoveFrame, "stand"> {
  /** The body turned to the left of the way, radians. */
  bodyYaw: number;
  /** Forward lean of the back, radians. */
  lean: number;
  /** Toes of the left foot to the left, radians. */
  leftToes: number;
}

const local = new Matrix4();
const body = new Matrix4();
const turn = new Quaternion();
const unit = new Vector3(1, 1, 1);
const up = new Vector3(0, 1, 0);
const v = new Vector3();
const axis = new Vector3(...MODEL.steerAxis).normalize();
const pivot = new Vector3(...MODEL.pivots.Steer);

/** Puts the player's node on the scooter and fills the pose: feet and hands where they hold on, in the world. */
export function poseRider(frame: DriverPoseFrame, node: Object3D | null, scooter: Matrix4, rider: Rider, steer: number, groundUnder: (foot: Point) => number): void {
  body.multiplyMatrices(scooter, local.compose(v.set(...rider.root), turn.setFromAxisAngle(up, rider.bodyYaw), unit));
  if (node) body.decompose(node.position, node.quaternion, v);

  frame.lean = rider.lean + rider.gaze * 0.1;
  frame.roll = frame.sit = frame.duck = 0;
  frame.headYaw = -rider.bodyYaw * 0.9 + steer * 0.6;
  frame.headPitch = rider.gaze * 0.35 - rider.lean * 0.7;

  const leg = (goal: LimbGoal, foot: Point, side: number) => {
    goal.target.set(foot[0], foot[1] + groundUnder(foot) + ANKLE, foot[2] - 0.02).applyMatrix4(scooter);
    goal.pole.set(side * 0.18, 0.1, 1).transformDirection(body);
    goal.weight = rider.legs;
  };
  leg(frame.legLeft, rider.footLeft, 1);
  leg(frame.legRight, rider.footRight, -1);
  frame.soles = { left: { weight: rider.legs, turn: rider.leftToes }, right: { weight: rider.legs, turn: -rider.bodyYaw * 0.7 } };

  turn.setFromAxisAngle(axis, steer);
  const arm = (goal: LimbGoal, hand: DriverPoseFrame["handLeft"], side: number, weight: number) => {
    // Palm down on the grip, the fingers over it.
    hand.fingers.set(side * -0.12, -0.3, 1).normalize();
    hand.palm.set(0, -1, -0.3).normalize();
    goal.target.set(MODEL.grip[0] * side, MODEL.grip[1], MODEL.grip[2]).addScaledVector(hand.fingers, -PALM_REACH).addScaledVector(hand.palm, -PALM_DEPTH);
    goal.target.sub(pivot).applyQuaternion(turn).add(pivot).applyMatrix4(scooter);
    hand.fingers.applyQuaternion(turn).transformDirection(scooter);
    hand.palm.applyQuaternion(turn).transformDirection(scooter);
    goal.pole.set(side * 0.55, -1, -0.45).transformDirection(body);
    goal.weight = weight;
    hand.turn = hand.curl = weight;
  };
  arm(frame.armLeft, frame.handLeft, 1, rider.handLeft);
  arm(frame.armRight, frame.handRight, -1, rider.handRight);
}

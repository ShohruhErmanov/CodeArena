import { Quaternion, Vector3, type Bone, type Object3D } from "three";

/**
 * Procedural driver posture applied on top of the avatar's clips (the characters have Idle, Walk, Run, Jump and
 * Land only). Torso, neck and head are turned about the body's own axes (left, up, forward), so the result does not
 * depend on how a rig rolls its bones; arms and legs are placed with an analytic two-bone IK (shoulder–elbow–wrist,
 * hip–knee–ankle) toward world-space targets the vehicle system computes. Works with the v3 rig and with the
 * Ready Player Me / Mixamo-style rig of the current player character.
 */
export interface LimbGoal {
  target: Vector3;
  /** Direction the knee or elbow should bend toward. */
  pole: Vector3;
  weight: number;
}

export interface DriverPoseFrame {
  /** Forward lean of the spine (radians) and sideways lean (positive to the body's right). */
  lean: number;
  roll: number;
  /** Ducking under the roof: 0…1. */
  duck: number;
  /** Seated recline: 0…1. */
  sit: number;
  headYaw: number;
  headPitch: number;
  legLeft: LimbGoal;
  legRight: LimbGoal;
  armLeft: LimbGoal;
  armRight: LimbGoal;
}

export function createPoseFrame(): DriverPoseFrame {
  const goal = (): LimbGoal => ({ target: new Vector3(), pole: new Vector3(0, 0, 1), weight: 0 });
  return { lean: 0, roll: 0, duck: 0, sit: 0, headYaw: 0, headPitch: 0, legLeft: goal(), legRight: goal(), armLeft: goal(), armRight: goal() };
}

export interface DriverBones {
  /** The avatar's root: its +X is the body's left, +Y up, +Z forward. */
  root: Object3D;
  spine: Bone;
  chest: Bone;
  neck: Bone;
  head: Bone;
  thighL: Bone;
  shinL: Bone;
  footL: Bone;
  thighR: Bone;
  shinR: Bone;
  footR: Bone;
  upperArmL: Bone;
  lowerArmL: Bone;
  handL: Bone;
  upperArmR: Bone;
  lowerArmR: Bone;
  handR: Bone;
}

type BoneKey = Exclude<keyof DriverBones, "root">;

/**
 * Bone names per rig, first match wins: the v3 rig (three.js strips dots: "upper_arm.L" becomes "upper_armL") and the
 * Ready Player Me / Mixamo naming of the player character.
 */
const BONE_NAMES: Record<BoneKey, readonly string[]> = {
  spine: ["spine", "Spine"],
  chest: ["chest", "Spine2"],
  neck: ["neck", "Neck"],
  head: ["head", "Head"],
  thighL: ["thighL", "LeftUpLeg"],
  shinL: ["shinL", "LeftLeg"],
  footL: ["footL", "LeftFoot"],
  thighR: ["thighR", "RightUpLeg"],
  shinR: ["shinR", "RightLeg"],
  footR: ["footR", "RightFoot"],
  upperArmL: ["upper_armL", "LeftArm"],
  lowerArmL: ["lower_armL", "LeftForeArm"],
  handL: ["handL", "LeftHand"],
  upperArmR: ["upper_armR", "RightArm"],
  lowerArmR: ["lower_armR", "RightForeArm"],
  handR: ["handR", "RightHand"],
};

export function findDriverBones(root: Object3D): DriverBones | null {
  const found = { root } as DriverBones;
  for (const [key, names] of Object.entries(BONE_NAMES) as Array<[BoneKey, readonly string[]]>) {
    const bone = names.map((n) => root.getObjectByName(n)).find((o): o is Bone => !!o && (o as Bone).isBone);
    if (!bone) return null;
    found[key] = bone;
  }
  return found;
}

/** Seat-back recline of the spine, radians (about 17°). */
export const SEAT_RECLINE = 0.3;

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const q = new Quaternion();
const qa = new Quaternion();
const qb = new Quaternion();
const qw = new Quaternion();
const identity = new Quaternion();
const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const n = new Vector3();
const p = new Vector3();
const e = new Vector3();
const ea = new Vector3();
const t = new Vector3();
const from = new Vector3();
const to = new Vector3();

const bodyQ = new Quaternion();
const worldAxis = new Vector3();

/**
 * Turns a bone by `angle` about one of the body's axes (in the avatar root's frame: +X left, +Y up, +Z forward), in
 * world space, so the meaning does not depend on the rig's bone rolls. A positive turn about X bends forward, about
 * Y turns to the left, about Z leans to the right.
 */
function turnBody(bones: DriverBones, bone: Bone, axis: Vector3, angle: number): void {
  if (angle === 0) return;
  bones.root.getWorldQuaternion(bodyQ);
  worldAxis.copy(axis).applyQuaternion(bodyQ);
  bone.updateWorldMatrix(true, false);
  bone.getWorldQuaternion(qa);
  qa.premultiply(q.setFromAxisAngle(worldAxis, angle));
  if (bone.parent) {
    bone.parent.getWorldQuaternion(qb);
    qa.premultiply(qb.invert());
  }
  bone.quaternion.copy(qa);
  bone.updateWorldMatrix(false, true);
}

/** Turns a bone (in world space) so that `dirFrom` becomes `dirTo`, by `weight`. */
function aim(bone: Bone, dirFrom: Vector3, dirTo: Vector3, weight: number): void {
  if (weight <= 0 || dirFrom.lengthSq() < 1e-10 || dirTo.lengthSq() < 1e-10) return;
  q.setFromUnitVectors(from.copy(dirFrom).normalize(), to.copy(dirTo).normalize());
  if (weight < 1) q.copy(qw.slerpQuaternions(identity, q, weight));
  bone.getWorldQuaternion(qa);
  const parent = bone.parent;
  qa.premultiply(q);
  if (parent) {
    parent.getWorldQuaternion(qb);
    qa.premultiply(qb.invert());
  }
  bone.quaternion.copy(qa);
  bone.updateWorldMatrix(false, true);
}

/** Two-bone IK: places `end` at the target (or as close as the limb reaches), bending toward the pole. */
export function solveTwoBone(upper: Bone, lower: Bone, end: Bone, goal: LimbGoal): void {
  if (goal.weight <= 0) return;
  upper.updateWorldMatrix(true, true);
  upper.getWorldPosition(a);
  lower.getWorldPosition(b);
  end.getWorldPosition(c);
  const la = a.distanceTo(b);
  const lb = b.distanceTo(c);
  t.copy(goal.target).sub(a);
  const d = Math.max(Math.abs(la - lb) + 1e-3, Math.min(la + lb - 1e-3, t.length()));
  n.copy(t).normalize();
  p.copy(goal.pole).addScaledVector(n, -goal.pole.dot(n));
  if (p.lengthSq() < 1e-8) p.copy(Z).addScaledVector(n, -Z.dot(n));
  p.normalize();
  const cosA = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d)));
  const sinA = Math.sqrt(1 - cosA * cosA);
  e.copy(a).addScaledVector(n, la * cosA).addScaledVector(p, la * sinA);
  aim(upper, b.sub(a), ea.copy(e).sub(a), goal.weight);
  lower.getWorldPosition(b);
  end.getWorldPosition(c);
  t.copy(a).addScaledVector(n, d);
  aim(lower, c.sub(b), t.sub(b), goal.weight);
}

/**
 * Applies the frame after the animation mixer has posed the skeleton. `blend` (0…1) scales the whole override,
 * so getting out can fade back to the clips.
 */
export function applyDriverPose(bones: DriverBones, frame: DriverPoseFrame): void {
  // Torso: reclined against the seat back (keeps the head under the roof), a forward bend to duck under the
  // roof line, plus the drive's lean and roll.
  turnBody(bones, bones.spine, X, -SEAT_RECLINE * frame.sit + 0.32 * frame.duck + frame.lean);
  turnBody(bones, bones.spine, Z, frame.roll);
  turnBody(bones, bones.chest, X, 0.18 * frame.duck);
  // Keep the eyes level while reclined or ducking; look where the car is going.
  turnBody(bones, bones.neck, X, -0.28 * frame.duck + 0.2 * frame.sit);
  turnBody(bones, bones.head, Y, frame.headYaw);
  turnBody(bones, bones.head, X, frame.headPitch);

  solveTwoBone(bones.thighL, bones.shinL, bones.footL, frame.legLeft);
  solveTwoBone(bones.thighR, bones.shinR, bones.footR, frame.legRight);
  solveTwoBone(bones.upperArmL, bones.lowerArmL, bones.handL, frame.armLeft);
  solveTwoBone(bones.upperArmR, bones.lowerArmR, bones.handR, frame.armRight);
}

export const POSE_AXES = { X, Y, Z } as const;

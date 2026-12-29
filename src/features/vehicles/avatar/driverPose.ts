import { Matrix4, Quaternion, Vector3, type Bone, type Object3D } from "three";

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

/** How a hand is held: turned (0…1) so that its fingers and palm face these world directions, fingers curled (0…1). */
export interface HandPose {
  turn: number;
  curl: number;
  fingers: Vector3;
  palm: Vector3;
}

export interface DriverPoseFrame {
  /** Forward lean of the spine (radians) and sideways lean (positive to the body's right). */
  lean: number;
  roll: number;
  /** Ducking under the roof: 0…1. */
  duck: number;
  /** Seated recline: 0…1. */
  sit: number;
  /** How far the seat back leans in this car, radians. */
  recline: number;
  headYaw: number;
  headPitch: number;
  legLeft: LimbGoal;
  legRight: LimbGoal;
  armLeft: LimbGoal;
  armRight: LimbGoal;
  handLeft: HandPose;
  handRight: HandPose;
  /** Feet that stand on something (a scooter): kept as flat as the clip has them. Absent in cars, where they hang from the shins. */
  soles?: { left: SolePose; right: SolePose };
}

export interface SolePose {
  weight: number;
  /** Toes to the left, radians. */
  turn: number;
}

/** Seat-back recline of the spine, radians (about 17°): how one sits in a car with room for the head. */
export const SEAT_RECLINE = 0.3;

export function createPoseFrame(): DriverPoseFrame {
  const goal = (): LimbGoal => ({ target: new Vector3(), pole: new Vector3(0, 0, 1), weight: 0 });
  const hand = (): HandPose => ({ turn: 0, curl: 0, fingers: new Vector3(0, 0, 1), palm: new Vector3(0, -1, 0) });
  return { lean: 0, roll: 0, duck: 0, sit: 0, recline: SEAT_RECLINE, headYaw: 0, headPitch: 0, legLeft: goal(), legRight: goal(), armLeft: goal(), armRight: goal(), handLeft: hand(), handRight: hand() };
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
  /** Null for a rig without finger bones (the v3 avatar has mittens): its hands are placed, not turned. */
  fingersL: HandRig | null;
  fingersR: HandRig | null;
}

/** The knuckles of a Ready Player Me hand and the pose they rest in. In the hand bone's own frame +Y is along the fingers and +Z out of the palm. */
interface HandRig {
  rest: Quaternion;
  knuckles: ReadonlyArray<{ bone: Bone; rest: Quaternion; curl: number }>;
  posed: boolean;
}

/** Bend of the three joints of a finger around something as thick as a steering wheel's rim, radians beyond rest. */
const FINGER_CURL = [0.55, 0.95, 0.7] as const;

function findHand(root: Object3D, hand: Bone, side: "Left" | "Right"): HandRig | null {
  const knuckles: Array<HandRig["knuckles"][number]> = [];
  for (const finger of ["Index", "Middle", "Ring", "Pinky"]) {
    for (const [joint, curl] of FINGER_CURL.entries()) {
      const bone = root.getObjectByName(`${side}Hand${finger}${joint + 1}`) as Bone | undefined;
      if (!bone?.isBone) return null;
      knuckles.push({ bone, rest: bone.quaternion.clone(), curl });
    }
  }
  return { rest: hand.quaternion.clone(), knuckles, posed: false };
}

/** Shows the head, or shrinks it to nothing for a camera that looks out of its eyes. The rest of the body stays. */
export function showHead(bones: DriverBones, shown: boolean): void {
  const scale = shown ? 1 : 0.001;
  if (bones.head.scale.x !== scale) bones.head.scale.setScalar(scale);
}

type BoneKey = Exclude<keyof DriverBones, "root" | "fingersL" | "fingersR">;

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
  found.fingersL = findHand(root, found.handL, "Left");
  found.fingersR = findHand(root, found.handR, "Right");
  return found;
}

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

const soleBefore = { left: new Quaternion(), right: new Quaternion() };

/** Gives a foot back the direction it had before the leg was bent, turned about the body's up axis. */
function levelFoot(bones: DriverBones, foot: Bone, before: Quaternion, pose: SolePose): void {
  if (pose.weight <= 0 || !foot.parent) return;
  bones.root.getWorldQuaternion(bodyQ);
  qa.setFromAxisAngle(worldAxis.copy(Y).applyQuaternion(bodyQ), pose.turn).multiply(before);
  foot.parent.getWorldQuaternion(qb);
  foot.quaternion.slerp(qa.premultiply(qb.invert()), pose.weight);
  foot.updateWorldMatrix(false, true);
}

const basis = new Matrix4();

/** Turns the hand and closes its fingers. Clips leave these bones nearly still, so the pose starts from rest and goes back to it. */
function poseHand(hand: Bone, rig: HandRig | null, pose: HandPose): void {
  if (!rig) return;
  const active = pose.turn > 0 || pose.curl > 0;
  if (!active && !rig.posed) return;
  rig.posed = active;
  hand.quaternion.copy(rig.rest);
  if (pose.turn > 0 && hand.parent) {
    to.copy(pose.fingers).normalize();
    from.copy(pose.palm).addScaledVector(to, -pose.palm.dot(to)).normalize();
    n.crossVectors(to, from);
    qa.setFromRotationMatrix(basis.makeBasis(n, to, from));
    hand.parent.getWorldQuaternion(qb);
    hand.quaternion.slerp(qa.premultiply(qb.invert()), pose.turn);
  }
  for (const k of rig.knuckles) k.bone.quaternion.copy(k.rest).multiply(q.setFromAxisAngle(X, k.curl * pose.curl));
  hand.updateWorldMatrix(false, true);
}

/**
 * Applies the frame after the animation mixer has posed the skeleton. `blend` (0…1) scales the whole override,
 * so getting out can fade back to the clips.
 */
export function applyDriverPose(bones: DriverBones, frame: DriverPoseFrame): void {
  // Torso: reclined against the seat back (keeps the head under the roof), a forward bend to duck under the
  // roof line, plus the drive's lean and roll.
  turnBody(bones, bones.spine, X, -frame.recline * frame.sit + 0.32 * frame.duck + frame.lean);
  turnBody(bones, bones.spine, Z, frame.roll);
  turnBody(bones, bones.chest, X, 0.18 * frame.duck);
  // Keep the eyes level while reclined or ducking; look where the car is going.
  turnBody(bones, bones.neck, X, -0.28 * frame.duck + (frame.recline - 0.1) * frame.sit);
  turnBody(bones, bones.head, Y, frame.headYaw);
  turnBody(bones, bones.head, X, frame.headPitch);

  const { soles } = frame;
  if (soles) {
    bones.footL.getWorldQuaternion(soleBefore.left);
    bones.footR.getWorldQuaternion(soleBefore.right);
  }
  solveTwoBone(bones.thighL, bones.shinL, bones.footL, frame.legLeft);
  solveTwoBone(bones.thighR, bones.shinR, bones.footR, frame.legRight);
  if (soles) {
    levelFoot(bones, bones.footL, soleBefore.left, soles.left);
    levelFoot(bones, bones.footR, soleBefore.right, soles.right);
  }
  solveTwoBone(bones.upperArmL, bones.lowerArmL, bones.handL, frame.armLeft);
  solveTwoBone(bones.upperArmR, bones.lowerArmR, bones.handR, frame.armRight);
  poseHand(bones.handL, bones.fingersL, frame.handLeft);
  poseHand(bones.handR, bones.fingersR, frame.handRight);
}

/** Lets go of whatever the hands held, once the driver is back on foot. */
export function releaseHands(bones: DriverBones): void {
  poseHand(bones.handL, bones.fingersL, OPEN_HAND);
  poseHand(bones.handR, bones.fingersR, OPEN_HAND);
}

const OPEN_HAND: HandPose = { turn: 0, curl: 0, fingers: new Vector3(0, 0, 1), palm: new Vector3(0, -1, 0) };

export const POSE_AXES = { X, Y, Z } as const;

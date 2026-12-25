import { describe, expect, it } from "vitest";
import { Bone, Group, Quaternion, Vector3 } from "three";
import { applyDriverPose, createPoseFrame, findDriverBones, releaseHands, showHead, solveTwoBone } from "./driverPose";

/** A leg like the rig's: hip at 0.9 m, thigh and shin 0.41 m each, pointing down +Y in their own frames. */
function leg() {
  const root = new Group();
  const thigh = new Bone();
  const shin = new Bone();
  const foot = new Bone();
  thigh.position.set(0, 0.9, 0);
  thigh.rotation.set(Math.PI, 0, 0); // local +Y points down
  shin.position.set(0, 0.41, 0);
  foot.position.set(0, 0.41, 0);
  root.add(thigh);
  thigh.add(shin);
  shin.add(foot);
  root.updateMatrixWorld(true);
  return { root, thigh, shin, foot };
}

const at = (b: Bone) => b.getWorldPosition(new Vector3());

describe("two-bone IK", () => {
  it("puts the foot on a reachable target, keeping the bone lengths", () => {
    const { thigh, shin, foot } = leg();
    const goal = createPoseFrame().legLeft;
    goal.target.set(0, 0.35, 0.55); // a pedal in front of a seated hip
    goal.pole.set(0, 1, 1);
    goal.weight = 1;
    solveTwoBone(thigh, shin, foot, goal);
    expect(at(foot).distanceTo(goal.target)).toBeLessThan(1e-3);
    expect(at(thigh).distanceTo(at(shin))).toBeCloseTo(0.41, 4);
    expect(at(shin).distanceTo(at(foot))).toBeCloseTo(0.41, 4);
    // The knee bends toward the pole (forward and up), not backward.
    expect(at(shin).z).toBeGreaterThan(0.1);
  });

  it("stretches toward a target out of reach without breaking the limb", () => {
    const { thigh, shin, foot } = leg();
    const goal = createPoseFrame().legLeft;
    goal.target.set(0, 0.9, 3);
    goal.weight = 1;
    solveTwoBone(thigh, shin, foot, goal);
    const reach = at(foot).sub(at(thigh));
    expect(reach.length()).toBeCloseTo(0.82, 2);
    expect(reach.normalize().z).toBeGreaterThan(0.99);
  });

  it("leaves the pose alone at weight 0 and goes part way at half weight", () => {
    const { thigh, shin, foot } = leg();
    const rest = at(foot);
    const goal = createPoseFrame().legLeft;
    goal.target.set(0, 0.5, 0.6);
    goal.weight = 0;
    solveTwoBone(thigh, shin, foot, goal);
    expect(at(foot).distanceTo(rest)).toBeLessThan(1e-9);
    goal.weight = 0.5;
    solveTwoBone(thigh, shin, foot, goal);
    const d = at(foot).distanceTo(goal.target);
    expect(d).toBeGreaterThan(0.01);
    expect(d).toBeLessThan(rest.distanceTo(goal.target));
  });
});

/** A Ready Player Me skeleton reduced to the bones the driver uses: every limb a chain, every finger three joints. */
function player(fingers = true) {
  const root = new Group();
  const bone = (name: string, parent: Group | Bone, x = 0, y = 0.25, z = 0) => {
    const b = new Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  };
  const spine2 = bone("Spine2", bone("Spine", root, 0, 1));
  bone("Head", bone("Neck", spine2));
  for (const side of ["Left", "Right"]) {
    const x = side === "Left" ? 0.2 : -0.2;
    bone(`${side}Foot`, bone(`${side}Leg`, bone(`${side}UpLeg`, root, x / 2, 0.9), 0, -0.4), 0, -0.4);
    const hand = bone(`${side}Hand`, bone(`${side}ForeArm`, bone(`${side}Arm`, spine2, x)));
    if (fingers) for (const f of ["Index", "Middle", "Ring", "Pinky"]) [1, 2, 3].reduce<Bone>((parent, i) => bone(`${side}Hand${f}${i}`, parent, 0, i === 1 ? 0.1 : 0.03), hand);
  }
  root.updateMatrixWorld(true);
  return { root, bones: findDriverBones(root)! };
}

describe("hands on the steering wheel", () => {
  it("turns the fingers and the palm where they are asked to, closes the fingers, and lets go again", () => {
    const { root, bones } = player();
    const finger = root.getObjectByName("LeftHandIndex2")!;
    const rest = { hand: bones.handL.quaternion.clone(), finger: finger.quaternion.clone() };
    const frame = createPoseFrame();
    frame.handLeft.turn = 1;
    frame.handLeft.curl = 1;
    frame.handLeft.fingers.set(0, 0, 1);
    frame.handLeft.palm.set(-1, 0, 0);
    // Twice: the pose starts from rest every frame, so it does not add up.
    applyDriverPose(bones, frame);
    applyDriverPose(bones, frame);
    const q = bones.handL.getWorldQuaternion(new Quaternion());
    expect(new Vector3(0, 1, 0).applyQuaternion(q).distanceTo(frame.handLeft.fingers)).toBeLessThan(1e-3);
    expect(new Vector3(0, 0, 1).applyQuaternion(q).distanceTo(frame.handLeft.palm)).toBeLessThan(1e-3);
    expect(finger.quaternion.angleTo(rest.finger)).toBeCloseTo(0.95, 3);
    releaseHands(bones);
    expect(bones.handL.quaternion.angleTo(rest.hand)).toBeLessThan(1e-6);
    expect(finger.quaternion.angleTo(rest.finger)).toBeLessThan(1e-6);
  });

  it("leaves a rig without finger bones alone, and hides only the head for the cockpit camera", () => {
    const { bones } = player(false);
    expect(bones.fingersL).toBeNull();
    const frame = createPoseFrame();
    frame.handLeft.turn = 1;
    expect(() => applyDriverPose(bones, frame)).not.toThrow();
    showHead(bones, false);
    expect(bones.head.scale.x).toBeLessThan(0.01);
    expect(bones.neck.scale.x).toBe(1);
    showHead(bones, true);
    expect(bones.head.scale.x).toBe(1);
  });
});

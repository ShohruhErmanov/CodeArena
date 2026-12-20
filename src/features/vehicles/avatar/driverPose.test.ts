import { describe, expect, it } from "vitest";
import { Bone, Group, Vector3 } from "three";
import { createPoseFrame, solveTwoBone } from "./driverPose";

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

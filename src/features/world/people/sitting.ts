import { Vector3, type Bone, type Object3D } from "three";
import { solveTwoBone, type LimbGoal } from "../../vehicles/avatar/driverPose";
import type { Rig } from "./look";

/** Length of the typing loop. */
export const SIT_SECONDS = 4;

/** Where a person at a desk has the hips, the ankles and the hands: metres in front of and above the middle of the chair. */
const HIPS = 0.6;
const ANKLE = { forward: 0.4, height: 0.1, aside: 0.12 };
const HANDS = { forward: 0.5, height: 0.82, aside: 0.13 };

const a = new Vector3();
const b = new Vector3();
const offset = new Vector3();
const goal: LimbGoal = { target: new Vector3(), pole: new Vector3(), weight: 1 };

function findBone(scene: Object3D, name: string): Bone {
  let found: Bone | null = null; // the ends of the limbs are plain nodes, which serves as well
  scene.traverse((o) => {
    if (!found && o.name === name) found = o as Bone;
  });
  if (!found) throw new Error(`The people model has no bone ${name}`);
  return found;
}

/** Moves a bone so that it stands at a point of the world. */
function putAt(object: Object3D, point: Vector3): void {
  object.parent!.updateWorldMatrix(true, false);
  object.position.copy(object.parent!.worldToLocal(point.clone()));
  object.updateWorldMatrix(false, true);
}

/**
 * Seats a rig that stands in its Idle pose and lets it type; `at` (0 to 1) is the moment of the loop. The feet of these
 * rigs do not hang on the shins: they are carried along to where the shins end.
 */
export function sitDown(scene: Object3D, rig: Rig, at: number): void {
  const bone = (name: string) => findBone(scene, `${rig}_${name}`);
  scene.updateMatrixWorld(true);
  const sides = [["L", 1], ["R", -1]] as const;
  const feet = sides.map(([side]) => {
    const foot = bone(`Foot${side}`);
    const ankle = bone(`LowerLeg${side}_end`);
    return { foot, away: foot.getWorldPosition(new Vector3()).sub(ankle.getWorldPosition(b)) };
  });
  const body = bone("Body");
  const hips = bone("UpperLegL").getWorldPosition(a).y;
  const turn = at * Math.PI * 2;
  body.getWorldPosition(b);
  putAt(body, offset.set(b.x, b.y - hips + HIPS + Math.sin(turn) * 0.004, b.z - 0.06));
  sides.forEach(([side, s], i) => {
    goal.target.set(s * ANKLE.aside, ANKLE.height, ANKLE.forward);
    goal.pole.set(s * 0.1, 1, 0.6);
    solveTwoBone(bone(`UpperLeg${side}`), bone(`LowerLeg${side}`), bone(`LowerLeg${side}_end`), goal);
    const { foot, away } = feet[i]!;
    putAt(foot, bone(`LowerLeg${side}_end`).getWorldPosition(new Vector3()).add(away));
    // Two hands that type a few words, pause and go on.
    const busy = Math.max(0, Math.sin(turn * 2 + s * 0.4));
    goal.target.set(s * (HANDS.aside + Math.sin(turn * 5) * 0.02 * busy), HANDS.height + Math.abs(Math.sin(turn * 11 + s)) * 0.014 * busy, HANDS.forward);
    goal.pole.set(s * 0.6, -1, -0.4);
    solveTwoBone(bone(`UpperArm${side}`), bone(`LowerArm${side}`), bone(`Wrist${side}`), goal);
  });
}

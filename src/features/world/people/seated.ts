import { Bone, Vector3 } from "three";
import { solveTwoBone, type LimbGoal } from "../../vehicles/avatar/driverPose";

/**
 * Sit: hands on the keyboard and the mouse, reading. Type: both hands on the keys. Discuss: at a table, talking with
 * one hand. Drive: both hands at a steering wheel, legs forward. The characters have no such clips, so their standing clip is bent into a chair (breathing stays in it).
 */
export type SeatedClip = "Sit" | "Type" | "Discuss" | "Drive";
export const SEATED_CLIPS: readonly SeatedClip[] = ["Sit", "Type", "Discuss"];

/** What somebody on a chair does: the clip that is blended over "Sit", and its share. "Idle" is standing: getting up. */
export interface SeatedAct {
  clip: SeatedClip | "Idle";
  share: number;
}

/** Metres above the floor. */
export interface SeatHeights {
  seat: number;
  desk: number;
  table: number;
  /** Middle of a steering wheel, ahead of the hips and above the floor: "Drive" is made too. */
  wheel?: { height: number; ahead: number; radius: number };
}

/** Where the fingers are, ahead of the middle of the hips, metres: people are seated this far from their keyboard. */
export const KEYBOARD_REACH = 0.58;
/** From the wrist to the fingertips, and from the surface of the seat to the hip joints. */
const HAND = 0.13;
const HIP_ABOVE_SEAT = 0.1;
const FEET_AHEAD = 0.4;
const PEDALS_AHEAD = 0.72;
const TURN = Math.PI * 2;

const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const axisInParent = new Vector3();

/** Turns a bone about an axis of the world, whatever way the rig rolls its bones. The models face +Z, their left is +X. */
function turn(bone: Bone, axis: Vector3, angle: number): void {
  const parent = bone.parent!;
  parent.updateWorldMatrix(true, false);
  axisInParent.copy(axis).transformDirection(parent.matrixWorld.clone().invert());
  bone.rotateOnWorldAxis(axisInParent, angle);
  bone.updateWorldMatrix(false, true);
}

function moveTo(bone: Bone, world: Vector3): void {
  bone.position.copy(bone.parent!.worldToLocal(world.clone()));
  bone.updateWorldMatrix(false, true);
}

interface Hands {
  left: Vector3;
  right: Vector3;
}

/** Wrists in the body's frame. `at` runs from 0 to 1 over the clip; whole numbers of cycles keep the loop seamless. */
function handsAt(clip: SeatedClip, at: number, { desk, table, wheel }: SeatHeights): Hands {
  const wave = (cycles: number, phase = 0) => Math.sin((at * cycles + phase) * TURN);
  const ahead = KEYBOARD_REACH - HAND;
  if (clip === "Type") {
    const tap = (cycles: number, phase: number) => 0.009 * Math.abs(wave(cycles, phase));
    return {
      left: new Vector3(0.1 + 0.012 * wave(2), desk + 0.055 + tap(4, 0), ahead + 0.01 * wave(1)),
      right: new Vector3(-0.1 + 0.014 * wave(3, 0.3), desk + 0.055 + tap(3, 0.25), ahead + 0.01 * wave(2, 0.4)),
    };
  }
  if (clip === "Drive") {
    const { height, ahead: away, radius } = wheel!;
    // At ten to two, with the small corrections every driver makes.
    const turn = 0.05 * wave(1) + 0.03 * wave(3, 0.2);
    const hold = (side: 1 | -1) => new Vector3(side * radius * 0.95, height + 0.05 + side * radius * turn, away - 0.1);
    return { left: hold(1), right: hold(-1) };
  }
  if (clip === "Sit") {
    return { left: new Vector3(0.12, desk + 0.05, ahead - 0.03), right: new Vector3(-0.27 + 0.01 * wave(1), desk + 0.05, ahead + 0.012 * wave(1, 0.2)) };
  }
  return {
    left: new Vector3(0.14, table + 0.05, 0.4),
    right: new Vector3(-0.2 - 0.05 * wave(1), table + 0.17 + 0.05 * wave(2, 0.1), 0.42 + 0.03 * wave(1, 0.3)),
  };
}

const LEAN: Record<SeatedClip, number> = { Sit: 0.2, Type: 0.26, Discuss: 0.12, Drive: -0.16 };

/** Bends a rig that stands in a frame of its standing clip into a chair. */
export function sitDown(bones: readonly Bone[], clip: SeatedClip, at: number, heights: SeatHeights): void {
  const bone = (name: string) => {
    const found = bones.find((b) => b.name.endsWith(`_${name}`));
    if (!found) throw new Error(`The people rig has no ${name}`);
    return found;
  };
  const sides = [{ side: "L", out: 1 }, { side: "R", out: -1 }] as const;
  // The feet of this rig do not hang on the shins: a stand-in ankle tells the leg where it ends.
  const ankles = sides.map(({ side }) => {
    const ankle = new Bone();
    const shin = bone(`LowerLeg${side}`);
    ankle.position.copy(shin.worldToLocal(bone(`Foot${side}`).getWorldPosition(new Vector3())));
    shin.add(ankle);
    return ankle;
  });

  const body = bone("Body");
  const hips = bone("UpperLegL").getWorldPosition(new Vector3()).lerp(bone("UpperLegR").getWorldPosition(new Vector3()), 0.5);
  moveTo(body, body.getWorldPosition(new Vector3()).add(new Vector3(0, heights.seat + HIP_ABOVE_SEAT - hips.y, -hips.z)));

  const wave = Math.sin(at * TURN);
  turn(bone("Abdomen"), X, LEAN[clip]);
  turn(bone("Neck"), X, clip === "Discuss" ? -LEAN[clip] + 0.04 * Math.sin(at * 2 * TURN) : -0.5 * LEAN[clip]);
  turn(bone("Head"), new Vector3(0, 1, 0), (clip === "Discuss" ? 0.16 : 0.04) * wave);

  const hands = handsAt(clip, at, heights);
  sides.forEach(({ side, out }, i) => {
    const foot = bone(`Foot${side}`);
    const ground = foot.getWorldPosition(new Vector3());
    const leg: LimbGoal = { target: new Vector3(out * 0.13, ground.y, clip === "Drive" ? PEDALS_AHEAD : FEET_AHEAD), pole: new Vector3(0, 1, 0.6), weight: 1 };
    solveTwoBone(bone(`UpperLeg${side}`), bone(`LowerLeg${side}`), ankles[i]!, leg);
    moveTo(foot, ankles[i]!.getWorldPosition(new Vector3()));

    const wrist = bone(`Wrist${side}`);
    const arm: LimbGoal = { target: side === "L" ? hands.left : hands.right, pole: new Vector3(out * 0.6, -1, -0.4), weight: 1 };
    solveTwoBone(bone(`UpperArm${side}`), bone(`LowerArm${side}`), wrist, arm);
    // Palms down; they hang beside the legs while standing.
    turn(wrist, Z, out * (clip === "Discuss" && side === "R" ? 0.5 : 1.25));
  });
  ankles.forEach((ankle) => ankle.removeFromParent());
}

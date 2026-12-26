import { AnimationMixer, LoopRepeat, Vector3, type Group } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

/** One moment of a stride, seen from the side. Angles in degrees, lengths in metres; phase 0 = left heel strike. */
export interface GaitSample {
  phase: number;
  /** Thigh forward of vertical (+) or behind it (−). */
  thigh: number;
  knee: number;
  /** Foot against shank, 0 = standing; + toes up. */
  ankle: number;
  /** Upper arm forward (+) or behind (−) of vertical. */
  upperArm: number;
  elbow: number;
  pelvisYaw: number;
  chestYaw: number;
  /** Pelvis tilted down to the left (+). */
  pelvisRoll: number;
  hips: Vector3;
  leftAnkle: Vector3;
  rightAnkle: Vector3;
  leftBall: Vector3;
  leftHand: Vector3;
  head: Vector3;
}

const deg = (radians: number) => (radians * 180) / Math.PI;
const pitch = (from: Vector3, to: Vector3) => deg(Math.atan2(to.z - from.z, from.y - to.y));

/** Plays a clip of a Mixamo-named character and reads the left side's joints at `count` even steps of its length. */
export function measureGait(gltf: GLTF, clipName: string, count = 100): GaitSample[] {
  const clip = gltf.animations.find((c) => c.name === clipName);
  if (!clip) throw new Error(`No clip "${clipName}"`);
  const model = clone(gltf.scene) as Group;
  const mixer = new AnimationMixer(model);
  const joint = (name: string) => {
    const bone = model.getObjectByName(name);
    if (!bone) throw new Error(`No joint "${name}"`);
    return () => bone.getWorldPosition(new Vector3());
  };
  const names = ["Hips", "Head", "LeftUpLeg", "RightUpLeg", "LeftLeg", "LeftFoot", "RightFoot", "LeftToeBase", "LeftArm", "RightArm", "LeftForeArm", "LeftHand"] as const;
  const read = Object.fromEntries(names.map((n) => [n, joint(n)])) as Record<(typeof names)[number], () => Vector3>;

  model.updateMatrixWorld(true);
  const footAngle = () => {
    const [knee, ankle, ball] = [read.LeftLeg(), read.LeftFoot(), read.LeftToeBase()];
    return deg(Math.atan2(ball.y - ankle.y, ball.z - ankle.z)) - pitch(knee, ankle);
  };
  const standing = footAngle();
  const action = mixer.clipAction(clip).setLoop(LoopRepeat, Infinity).play();

  const samples: GaitSample[] = [];
  for (let i = 0; i < count; i += 1) {
    action.time = (i / count) * clip.duration;
    mixer.update(0);
    model.updateMatrixWorld(true);
    const [hip, knee, ankle] = [read.LeftUpLeg(), read.LeftLeg(), read.LeftFoot()];
    const [shoulder, elbow, hand] = [read.LeftArm(), read.LeftForeArm(), read.LeftHand()];
    const [hipR, shoulderR] = [read.RightUpLeg(), read.RightArm()];
    samples.push({
      phase: i / count,
      thigh: pitch(hip, knee),
      knee: deg(knee.clone().sub(hip).angleTo(ankle.clone().sub(knee))),
      ankle: footAngle() - standing,
      upperArm: pitch(shoulder, elbow),
      elbow: deg(elbow.clone().sub(shoulder).angleTo(hand.clone().sub(elbow))),
      // The left side forward counts as positive.
      pelvisYaw: deg(Math.atan2(hip.z - hipR.z, hip.x - hipR.x)),
      chestYaw: deg(Math.atan2(shoulder.z - shoulderR.z, shoulder.x - shoulderR.x)),
      pelvisRoll: deg(Math.atan2(hipR.y - hip.y, hip.x - hipR.x)),
      hips: read.Hips(),
      leftAnkle: ankle,
      rightAnkle: read.RightFoot(),
      leftBall: read.LeftToeBase(),
      leftHand: hand,
      head: read.Head(),
    });
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(model);
  return samples;
}

export function range(samples: readonly GaitSample[], pick: (s: GaitSample) => number): { min: number; max: number; at: number; size: number } {
  let min = Infinity;
  let max = -Infinity;
  let at = 0;
  for (const s of samples) {
    const v = pick(s);
    if (v < min) min = v;
    if (v > max) [max, at] = [v, s.phase];
  }
  return { min, max, at, size: max - min };
}

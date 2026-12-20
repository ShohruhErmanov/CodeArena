import { AnimationMixer, DataTexture, DataUtils, HalfFloatType, LinearFilter, Matrix4, RGBAFormat, SkinnedMesh, type AnimationClip, type Object3D } from "three";
import type { Rig } from "./look";

export type ClipName = "Walk" | "Idle" | "Wave" | "Talk";
const CLIP_NAMES: readonly ClipName[] = ["Walk", "Idle", "Wave", "Talk"];
const RIGS: readonly Rig[] = ["Man", "Woman"];
const FRAMES_PER_SECOND = 30;

interface BakedClip {
  /** Row of the first frame; the row after the last frame repeats it, so a loop has no seam. */
  row: number;
  frames: number;
  duration: number;
}

export interface Poses {
  /** One row per frame, three texels per joint: the upper rows of the matrix that moves a vertex from the bind pose. */
  texture: DataTexture;
  clips: Record<Rig, Record<ClipName, BakedClip>>;
}

/** Row to read for a moment of a clip, `at` from 0 to 1. Between two rows the GPU blends them. */
export function poseRow(clip: BakedClip, at: number): number {
  return clip.row + Math.min(1, Math.max(0, at)) * clip.frames;
}

/** Plays every clip once and writes the skeletons into a texture, so the GPU can pose each person on its own. */
export function bakePoses(scene: Object3D, animations: readonly AnimationClip[]): Poses {
  const skeletons = RIGS.map((rig) => {
    let found: SkinnedMesh | null = null;
    scene.traverse((object) => {
      if (!found && object instanceof SkinnedMesh && object.name.startsWith(`${rig}_`)) found = object;
    });
    if (!found) throw new Error(`The people model has no ${rig}`);
    return (found as SkinnedMesh).skeleton;
  });
  const joints = skeletons[0]!.bones.length;
  let rows = 0;
  const clips = Object.fromEntries(
    RIGS.map((rig) => [
      rig,
      Object.fromEntries(
        CLIP_NAMES.map((name) => {
          const clip = animations.find((a) => a.name === `${rig}_${name}`);
          if (!clip) throw new Error(`The people model has no clip ${rig}_${name}`);
          const baked: BakedClip = { row: rows, frames: Math.round(clip.duration * FRAMES_PER_SECOND), duration: clip.duration };
          rows += baked.frames + 1;
          return [name, baked];
        }),
      ),
    ]),
  ) as Poses["clips"];

  const width = joints * 3;
  const data = new Uint16Array(width * rows * 4);
  const matrix = new Matrix4();
  RIGS.forEach((rig, rigIndex) => {
    const { bones, boneInverses } = skeletons[rigIndex]!;
    for (const name of CLIP_NAMES) {
      const { row, frames, duration } = clips[rig][name];
      const mixer = new AnimationMixer(scene);
      mixer.clipAction(animations.find((a) => a.name === `${rig}_${name}`)!).play();
      for (let frame = 0; frame <= frames; frame += 1) {
        mixer.setTime((duration * (frame % frames)) / frames);
        scene.updateMatrixWorld(true);
        bones.forEach((bone, joint) => {
          const e = matrix.multiplyMatrices(bone.matrixWorld, boneInverses[joint]!).elements;
          for (let line = 0; line < 3; line += 1) {
            const at = ((row + frame) * width + joint * 3 + line) * 4;
            for (let column = 0; column < 4; column += 1) data[at + column] = DataUtils.toHalfFloat(e[column * 4 + line]!);
          }
        });
      }
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
    }
  });
  const texture = new DataTexture(data, width, rows, RGBAFormat, HalfFloatType);
  // Texels are read at their middle across, and between two frames down: only frames blend.
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, clips };
}

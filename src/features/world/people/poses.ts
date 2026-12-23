import { AnimationMixer, DataTexture, DataUtils, HalfFloatType, LinearFilter, Matrix4, RGBAFormat, SkinnedMesh, type AnimationClip, type Bone, type Object3D } from "three";
import type { Rig } from "./look";
import { SEATED_CLIPS, sitDown, type SeatedClip, type SeatHeights } from "./seated";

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
  /** The seated clips exist only where the heights of a room's seats were given. */
  clips: Record<Rig, Record<ClipName, BakedClip> & Partial<Record<SeatedClip, BakedClip>>>;
}

/** Row to read for a moment of a clip, `at` from 0 to 1. Between two rows the GPU blends them. */
export function poseRow(clip: BakedClip, at: number): number {
  return clip.row + Math.min(1, Math.max(0, at)) * clip.frames;
}

/** Runs `pose` and `read`, then puts the bones back: the mixer only writes what has changed since its last frame. */
function posedFor(bones: readonly Bone[], pose: () => void, read: () => void): void {
  const before = bones.map((b) => ({ position: b.position.clone(), quaternion: b.quaternion.clone() }));
  pose();
  read();
  bones.forEach((b, i) => {
    b.position.copy(before[i]!.position);
    b.quaternion.copy(before[i]!.quaternion);
  });
}

const isSeated = (name: ClipName | SeatedClip): name is SeatedClip => (SEATED_CLIPS as readonly string[]).includes(name);
/** The clip of the file a baked clip is made from. */
const sourceOf = (name: ClipName | SeatedClip): ClipName => (isSeated(name) ? "Idle" : name);

/** Plays every clip once and writes the skeletons into a texture, so the GPU can pose each person on its own. */
export function bakePoses(scene: Object3D, animations: readonly AnimationClip[], seats?: SeatHeights): Poses {
  const names: readonly (ClipName | SeatedClip)[] = seats ? [...CLIP_NAMES, ...SEATED_CLIPS] : CLIP_NAMES;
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
        names.map((name) => {
          const clip = animations.find((a) => a.name === `${rig}_${sourceOf(name)}`);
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
    for (const name of names) {
      const { row, frames, duration } = clips[rig][name]!;
      const mixer = new AnimationMixer(scene);
      mixer.clipAction(animations.find((a) => a.name === `${rig}_${sourceOf(name)}`)!).play();
      for (let frame = 0; frame <= frames; frame += 1) {
        mixer.setTime((duration * (frame % frames)) / frames);
        scene.updateMatrixWorld(true);
        const write = () =>
          bones.forEach((bone, joint) => {
            const e = matrix.multiplyMatrices(bone.matrixWorld, boneInverses[joint]!).elements;
            for (let line = 0; line < 3; line += 1) {
              const at = ((row + frame) * width + joint * 3 + line) * 4;
              for (let column = 0; column < 4; column += 1) data[at + column] = DataUtils.toHalfFloat(e[column * 4 + line]!);
            }
          });
        if (seats && isSeated(name)) posedFor(bones, () => sitDown(bones, name, (frame % frames) / frames, seats), write);
        else write();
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

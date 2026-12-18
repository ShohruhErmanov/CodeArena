import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { Vector3, type Group } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { JUMP_CLIP_DURATION } from "../../src/features/avatar/animations/animationStateMachine";
import { AvatarAnimator } from "../../src/features/avatar/animations/AvatarAnimator";
import { AVATAR_CLIPS } from "../../src/features/avatar/types/avatar";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

let gltf: GLTF;

beforeAll(async () => {
  const buffer = readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS.developerAvatar.path));
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  gltf = await new Promise((resolve, reject) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(arrayBuffer, "", resolve, reject));
});

const DT = 1 / 60;
const walk = { grounded: true, speed: 3, verticalSpeed: 0, airTime: 0, landTimer: 0 };
const still = { grounded: true, speed: 0, verticalSpeed: 0, airTime: 0, landTimer: 0 };

function run(animator: AvatarAnimator, seconds: number, sample: typeof walk) {
  for (let i = 0; i < seconds / DT; i += 1) animator.update(DT, sample);
}

describe("AvatarAnimator on the real avatar GLB", () => {
  it("binds all five clips and starts in Idle", () => {
    const animator = new AvatarAnimator(clone(gltf.scene) as Group, gltf.animations);
    expect(animator.availableClips.sort()).toEqual(["Idle", "Jump", "Land", "Run", "Walk"]);
    expect(animator.clip).toBe("Idle");
    animator.dispose();
  });

  it("cross-fades to Walk when moving and actually poses the skeleton", () => {
    const model = clone(gltf.scene) as Group;
    const thigh = model.getObjectByName("thighL")!;
    const animator = new AvatarAnimator(model, gltf.animations);
    run(animator, 0.3, still);
    const idleRotation = thigh.quaternion.clone();
    run(animator, 0.6, walk);
    expect(animator.clip).toBe("Walk");
    expect(animator.activeAction?.getClip().name).toBe("Walk");
    expect(thigh.quaternion.angleTo(idleRotation)).toBeGreaterThan(0.05);
    animator.dispose();
  });

  it("plays Jump in the air and Land after touching down, then settles in Idle", () => {
    const animator = new AvatarAnimator(clone(gltf.scene) as Group, gltf.animations);
    run(animator, 0.3, { grounded: false, speed: 0, verticalSpeed: -1, airTime: 0.5, landTimer: 0 });
    expect(animator.clip).toBe("Jump");
    animator.update(DT, { grounded: true, speed: 0, verticalSpeed: 0, airTime: 0, landTimer: 0.38 });
    expect(animator.clip).toBe("Land");
    run(animator, 0.5, still);
    expect(animator.clip).toBe("Idle");
    animator.dispose();
  });

  it("survives the StrictMode sequence: dispose, then a new animator on the same model", () => {
    const model = clone(gltf.scene) as Group;
    const first = new AvatarAnimator(model, gltf.animations);
    first.update(DT, walk);
    first.dispose();
    const second = new AvatarAnimator(model, gltf.animations);
    expect(() => run(second, 0.5, walk)).not.toThrow();
    expect(second.clip).toBe("Walk");
    second.dispose();
  });

  const sprint = { ...walk, speed: 6.4 };
  const totalWeight = (animator: AvatarAnimator) => AVATAR_CLIPS.reduce((sum, clip) => sum + animator.weightOf(clip), 0);

  it("keeps the same foot in front when changing gait at any moment", () => {
    const x = new Vector3();
    const gap = (model: Group) => {
      model.updateMatrixWorld(true);
      const left = model.getObjectByName("footL")!.getWorldPosition(x).z;
      return left - model.getObjectByName("footR")!.getWorldPosition(x).z;
    };
    for (let at = 0.5; at < 1.1; at += 0.05) {
      for (const [from, to] of [[walk, sprint], [sprint, walk]] as const) {
        const model = clone(gltf.scene) as Group;
        const animator = new AvatarAnimator(model, gltf.animations);
        run(animator, at, from);
        let widest = 0;
        // One stride after the change: the legs must still swing fully apart in both directions.
        for (let i = 0; i < 30; i += 1) {
          animator.update(DT, to);
          widest = Math.max(widest, Math.abs(gap(model)));
          const walking = animator.weightOf("Walk");
          if (walking > 0 && walking < 1) expect(totalWeight(animator)).toBeCloseTo(1);
        }
        expect(widest).toBeGreaterThan(0.6);
        animator.dispose();
      }
    }
  });

  it("never lets the rest pose show: weights add up to one through interrupted fades", () => {
    const animator = new AvatarAnimator(clone(gltf.scene) as Group, gltf.animations);
    const air = { grounded: false, speed: 6.4, verticalSpeed: 5, airTime: 0.02, landTimer: 0 };
    const landing = { ...sprint, landTimer: 0.3 };
    for (const [seconds, sample] of [[0.15, walk], [0.14, sprint], [0.13, still], [0.05, air], [0.04, landing], [0.03, air], [0.2, landing], [0.13, walk], [0.6, still]] as const) {
      for (let t = 0; t < seconds; t += DT) {
        animator.update(DT, sample);
        expect(totalWeight(animator)).toBeCloseTo(1);
      }
    }
    expect(animator.weightOf("Idle")).toBe(1);
    animator.dispose();
  });

  it("settles into the standing pose at once, even in the middle of a fade", () => {
    const animator = new AvatarAnimator(clone(gltf.scene) as Group, gltf.animations);
    run(animator, 0.5, sprint);
    run(animator, 0.14, still);
    animator.settle();
    expect(animator.clip).toBe("Idle");
    expect(animator.weightOf("Idle")).toBe(1);
    animator.dispose();
  });

  it("has the jump length the playback rate assumes", () => {
    expect(gltf.animations.find((clip) => clip.name === "Jump")!.duration).toBeCloseTo(JUMP_CLIP_DURATION, 2);
  });
});

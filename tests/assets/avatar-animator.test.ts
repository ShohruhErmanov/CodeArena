import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { Group } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { AvatarAnimator } from "../../src/features/avatar/animations/AvatarAnimator";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

let gltf: GLTF;

beforeAll(async () => {
  const buffer = readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS.developerAvatar.path));
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  gltf = await new Promise((resolve, reject) => new GLTFLoader().parse(arrayBuffer, "", resolve, reject));
});

const DT = 1 / 60;
const walk = { grounded: true, speed: 3, airTime: 0, landTimer: 0 };
const still = { grounded: true, speed: 0, airTime: 0, landTimer: 0 };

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
    run(animator, 0.3, { grounded: false, speed: 0, airTime: 0.5, landTimer: 0 });
    expect(animator.clip).toBe("Jump");
    animator.update(DT, { grounded: true, speed: 0, airTime: 0, landTimer: 0.38 });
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
});

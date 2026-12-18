import { readFileSync } from "node:fs";
import path from "node:path";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Box3, Vector3, type Object3D, type SkinnedMesh } from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { AvatarAnimator } from "../../src/features/avatar/animations/AvatarAnimator";
import {
  BASE_MODULES, DEFAULT_DETAILS, GLASSES, HAIR_STYLES, modulesFor, TOPS, WARDROBE_MODULES, type AvatarDetails,
} from "../../src/features/avatar/customization/wardrobe";
import { AvatarBody } from "../../src/features/avatar/model/AvatarBody";
import { AVATAR_MATERIAL_NAMES } from "../../src/features/avatar/types/avatar";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

type AvatarFile = "developerAvatar" | "avatarWardrobe" | "developerAvatarLite" | "avatarWardrobeLite";

function load(id: AvatarFile): Promise<GLTF> {
  const file = readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS[id].path));
  const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes, "", resolve, reject));
}

function skinned(root: Object3D): SkinnedMesh[] {
  const found: SkinnedMesh[] = [];
  root.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh) found.push(o as SkinnedMesh);
  });
  return found;
}

const looks: AvatarDetails[] = HAIR_STYLES.flatMap((hair) =>
  TOPS.flatMap((top) => GLASSES.map((glasses) => ({ ...DEFAULT_DETAILS, hair: hair.id, top: top.id, glasses: glasses.id }))),
);

const DETAILS = [
  { detail: "full", files: ["developerAvatar", "avatarWardrobe"], triangles: 28_000 },
  // With the heaviest choices; the default look is about 10,300.
  { detail: "lite", files: ["developerAvatarLite", "avatarWardrobeLite"], triangles: 12_000 },
] as const;

describe.each(DETAILS)("avatar modules, $detail", ({ files, triangles }) => {
  let avatar: GLTF;
  let wardrobe: GLTF;
  let sources: Object3D[];
  beforeAll(async () => {
    [avatar, wardrobe] = await Promise.all([load(files[0]), load(files[1])]);
    sources = [avatar.scene, wardrobe.scene];
  });

  it("offers exactly the modules that the two files contain", () => {
    const modules = (gltf: GLTF) => gltf.scene.children[0]!.children.filter((o) => !(o as { isBone?: boolean }).isBone).map((o) => o.name).sort();
    expect(modules(avatar)).toEqual([...BASE_MODULES].sort());
    expect(modules(wardrobe)).toEqual([...WARDROBE_MODULES].sort());
    expect(wardrobe.animations).toHaveLength(0);
  });

  it("draws every look with one mesh per material, within the triangle budget", () => {
    const body = new AvatarBody(avatar.scene, true);
    const slots = new Set<string>([...Object.values(AVATAR_MATERIAL_NAMES), "CA_Avatar_Eyes"]);
    for (const details of looks) {
      body.dress(modulesFor(details, true), sources);
      const meshes = skinned(body.root);
      const label = `${details.hair} ${details.top} ${details.glasses}`;
      expect(new Set(meshes.map((m) => m.name)).size, label).toBe(meshes.length);
      for (const mesh of meshes) expect(slots, label).toContain(mesh.name);
      expect(meshes.reduce((sum, m) => sum + m.geometry.index!.count / 3, 0), label).toBeLessThanOrEqual(triangles);
    }
    body.dispose();
  });

  it("leaves the cached files alone, so a second avatar can be dressed from them", () => {
    const before = skinned(avatar.scene).length;
    const body = new AvatarBody(avatar.scene, true);
    body.dress(modulesFor(DEFAULT_DETAILS, true), sources);
    body.dispose();
    expect(skinned(avatar.scene)).toHaveLength(before);
    body.dress(modulesFor(DEFAULT_DETAILS, true), sources);
    expect(skinned(body.root).length).toBe(8);
  });

  it("keeps wardrobe pieces in place and moving with the same joints after merging", () => {
    const body = new AvatarBody(avatar.scene, true);
    body.dress(["Top_jacket"], sources);
    const animator = new AvatarAnimator(body.root, avatar.animations);
    const original = skinned(wardrobe.scene.getObjectByName("Top_jacket")!).find((m) => (m.material as { name: string }).name === AVATAR_MATERIAL_NAMES.hoodie)!;
    const merged = skinned(body.root).find((m) => m.name === AVATAR_MATERIAL_NAMES.hoodie)!;
    const running = { grounded: true, speed: 6, verticalSpeed: 0, airTime: 0, landTimer: 1 };
    for (let i = 0; i < 40; i += 1) animator.update(1 / 60, running);
    // Pose the untouched wardrobe skeleton the same way.
    for (const bone of original.skeleton.bones) {
      const posed = merged.skeleton.getBoneByName(bone.name)!;
      bone.position.copy(posed.position);
      bone.quaternion.copy(posed.quaternion);
    }
    body.root.updateMatrixWorld(true);
    wardrobe.scene.updateMatrixWorld(true);
    const a = new Vector3();
    const b = new Vector3();
    let moved = 0;
    for (let i = 0; i < original.geometry.attributes.position!.count; i += 97) {
      original.localToWorld(original.getVertexPosition(i, a));
      merged.localToWorld(merged.getVertexPosition(i, b));
      expect(a.distanceTo(b), `vertex ${i}`).toBeLessThan(0.0015);
      moved = Math.max(moved, b.distanceTo(new Vector3().fromBufferAttribute(merged.geometry.attributes.position!, i)));
    }
    expect(moved).toBeGreaterThan(0.05);
    animator.dispose();
  });

  it("keeps every look between the ground and 1.86 m, and hair and glasses at the head", () => {
    for (const details of looks) {
      const body = new AvatarBody(avatar.scene, true);
      body.dress(modulesFor(details, true), sources);
      const box = new Box3();
      for (const mesh of skinned(body.root)) box.union(new Box3().setFromBufferAttribute(mesh.geometry.attributes.position as never));
      expect(box.min.y).toBeGreaterThan(-0.01);
      expect(box.max.y).toBeLessThan(1.86);
      if (details.glasses !== "none") {
        body.dress([`Glasses_${details.glasses}`], sources);
        const frame = new Box3().setFromBufferAttribute(skinned(body.root)[0]!.geometry.attributes.position as never);
        expect(frame.min.y).toBeGreaterThan(1.63);
        expect(frame.max.y).toBeLessThan(1.70);
        expect(frame.max.z).toBeGreaterThan(0.1); // in front of the eyes
      }
      body.dispose();
    }
  });
});

describe("light avatar", () => {
  it("has the joints, clips and timing of the full one", async () => {
    const [full, lite] = await Promise.all([load("developerAvatar"), load("developerAvatarLite")]);
    const joints = (gltf: GLTF) => skinned(gltf.scene)[0]!.skeleton.bones.map((b) => `${b.parent!.name}>${b.name}`).sort();
    const clips = (gltf: GLTF) => gltf.animations.map((c) => `${c.name} ${c.duration.toFixed(3)} ${c.tracks.length}`).sort();
    expect(joints(lite)).toEqual(joints(full));
    expect(clips(lite)).toEqual(clips(full));
  });
});

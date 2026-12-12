import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { Box3, type Mesh, type Object3D, type SkinnedMesh } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import { AVATAR_CLIPS, AVATAR_MATERIAL_NAMES } from "../../src/features/avatar/types/avatar";
import { BUILDINGS } from "../../src/features/world/config/buildings";

const fileOf = (id: keyof typeof MODEL_ASSETS) => path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS[id].path);

function parse(file: string): Promise<GLTF> {
  const buffer = readFileSync(file);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => new GLTFLoader().parse(arrayBuffer, "", resolve, reject));
}

function meshes(root: Object3D): Mesh[] {
  const found: Mesh[] = [];
  root.traverse((o) => {
    if ((o as Mesh).isMesh) found.push(o as Mesh);
  });
  return found;
}

function triangles(list: Mesh[]): number {
  return list.reduce((sum, m) => sum + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position!.count) / 3, 0);
}

describe("asset registry", () => {
  it("every registered asset exists and is within its byte and triangle budget", async () => {
    for (const id of Object.keys(MODEL_ASSETS) as Array<keyof typeof MODEL_ASSETS>) {
      const size = statSync(fileOf(id)).size;
      expect(size, id).toBeLessThanOrEqual(MODEL_ASSETS[id].maxBytes);
      const gltf = await parse(fileOf(id));
      expect(triangles(meshes(gltf.scene)), id).toBeLessThanOrEqual(MODEL_ASSETS[id].maxTriangles);
    }
  });

  it("builds URLs under the deploy base path", () => {
    expect(assetUrl(MODEL_ASSETS.developerAvatar, "/")).toBe("/assets/3d/characters/developer-avatar.glb");
    expect(assetUrl(MODEL_ASSETS.developerAvatar, "/app")).toBe("/app/assets/3d/characters/developer-avatar.glb");
  });

  it("rejects corrupt files and reports a readable reason", async () => {
    const corrupt = new TextEncoder().encode("not a glb at all").buffer as ArrayBuffer;
    // GLTFLoader throws synchronously for non-glTF bytes and calls onError for later failures;
    // fiber's useLoader turns both into a rejected promise, which the asset error boundary catches.
    const error = await new Promise<unknown>((resolve) => {
      try {
        new GLTFLoader().parse(corrupt, "", () => resolve(null), resolve);
      } catch (thrown) {
        resolve(thrown);
      }
    });
    expect(error).not.toBeNull();
    expect(describeAssetError(error)).toBe("file is not a valid glTF model");
    expect(describeAssetError(new Error("HTTP 404 Not Found"))).toBe("file not found");
  });
});

describe("developer-avatar.glb", () => {
  it("is one skinned mesh bound to a 13-bone skeleton", async () => {
    const gltf = await parse(fileOf("developerAvatar"));
    const skinned: SkinnedMesh[] = [];
    gltf.scene.traverse((o) => {
      if ((o as SkinnedMesh).isSkinnedMesh) skinned.push(o as SkinnedMesh);
    });
    expect(skinned.length).toBeGreaterThan(0);
    const bones = skinned[0]!.skeleton.bones.map((b) => b.name).sort();
    expect(bones).toHaveLength(13);
    for (const name of ["hips", "spine", "chest", "neck", "head", "thigh.L", "shin.R", "upper_arm.L", "lower_arm.R"]) {
      expect(bones).toContain(name.replace(".", ""));
    }
  });

  it("ships the five locomotion clips with real bone tracks", async () => {
    const gltf = await parse(fileOf("developerAvatar"));
    const names = gltf.animations.map((clip) => clip.name).sort();
    expect(names).toEqual([...AVATAR_CLIPS].sort());
    for (const clip of gltf.animations) {
      expect(clip.tracks.length, clip.name).toBeGreaterThanOrEqual(13);
      expect(clip.duration, clip.name).toBeGreaterThan(0.2);
    }
    const walk = gltf.animations.find((c) => c.name === "Walk")!;
    const thigh = walk.tracks.find((t) => t.name.startsWith("thighL") && t.name.endsWith(".quaternion"))!;
    const first = Array.from(thigh.values.slice(0, 4));
    const middle = Array.from(thigh.values.slice(Math.floor(thigh.times.length / 4) * 4, Math.floor(thigh.times.length / 4) * 4 + 4));
    expect(first).not.toEqual(middle); // the leg actually moves
  });

  it("is a 1.6–1.9 m character with its origin between the feet", async () => {
    const gltf = await parse(fileOf("developerAvatar"));
    const box = new Box3().setFromObject(gltf.scene);
    expect(box.min.y).toBeCloseTo(0, 1);
    expect(box.max.y).toBeGreaterThan(1.6);
    expect(box.max.y).toBeLessThan(1.9);
    expect(Math.abs(box.min.x + box.max.x)).toBeLessThan(0.05);
  });

  it("names its materials so outfits can recolour them", async () => {
    const gltf = await parse(fileOf("developerAvatar"));
    const names = new Set(meshes(gltf.scene).map((m) => (m.material as { name: string }).name));
    for (const name of Object.values(AVATAR_MATERIAL_NAMES)) expect(names).toContain(name);
  });
});

describe("tech-district.glb", () => {
  it("contains one node per Tech District building, matching the registry footprint", async () => {
    const gltf = await parse(fileOf("techDistrict"));
    const tech = BUILDINGS.filter((b) => b.districtId === "tech");
    expect(tech).toHaveLength(3);
    for (const building of tech) {
      const node = gltf.scene.getObjectByName(`Tech_${building.id}`);
      expect(node, building.id).toBeDefined();
      const box = new Box3().setFromObject(node!);
      const cx = (box.min.x + box.max.x) / 2;
      const cz = (box.min.z + box.max.z) / 2;
      expect(Math.abs(cx - building.center[0]), `${building.id} x`).toBeLessThan(0.5);
      expect(Math.abs(cz - building.center[1]), `${building.id} z`).toBeLessThan(0.5);
      expect(Math.abs(box.max.x - box.min.x - building.size[0]), `${building.id} width`).toBeLessThan(1);
      expect(Math.abs(box.max.z - box.min.z - building.size[1]), `${building.id} depth`).toBeLessThan(1);
      expect(box.min.y).toBeCloseTo(0, 1);
      expect(box.max.y).toBeGreaterThanOrEqual(building.height - 0.5);
      expect(box.max.y).toBeLessThanOrEqual(building.height + 2);
    }
  });
});

import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { Box3, type Mesh, type MeshStandardMaterial, type Object3D } from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

const asset = MODEL_ASSETS.developerTower;
const file = path.resolve(import.meta.dirname, "../../public", asset.path);

function parse(buffer: Buffer): Promise<GLTF> {
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => new GLTFLoader().parse(arrayBuffer, "", resolve, reject));
}

function meshes(root: Object3D): Mesh[] {
  const found: Mesh[] = [];
  root.traverse((object) => {
    if ((object as Mesh).isMesh) found.push(object as Mesh);
  });
  return found;
}

describe("developer-tower.glb", () => {
  it("exists within the byte budget", () => {
    const size = statSync(file).size;
    expect(size).toBeGreaterThan(1_000);
    expect(size).toBeLessThanOrEqual(asset.maxBytes);
  });

  it("parses with three's GLTFLoader and has the expected structure", async () => {
    const gltf = await parse(readFileSync(file));
    const tower = gltf.scene.getObjectByName("CodeArena_Developer_Tower");
    expect(tower).toBeDefined();

    const allMeshes = meshes(gltf.scene);
    const materials = new Set(allMeshes.map((mesh) => (mesh.material as MeshStandardMaterial).name));
    expect([...materials].sort()).toEqual(
      ["CA_AccentBlue", "CA_AccentViolet", "CA_Glass", "CA_Metal", "CA_MetalDark", "CA_Signage"].sort(),
    );
    // One primitive per material keeps the tower at 6 draw calls.
    expect(allMeshes.length).toBe(materials.size);

    const triangles = allMeshes.reduce((sum, mesh) => {
      const index = mesh.geometry.index;
      return sum + (index ? index.count : mesh.geometry.attributes.position!.count) / 3;
    }, 0);
    expect(triangles).toBeLessThanOrEqual(asset.maxTriangles);
  });

  it("has its origin at the base centre with real-world scale (metres, y-up)", async () => {
    const gltf = await parse(readFileSync(file));
    const bounds = new Box3().setFromObject(gltf.scene);
    expect(bounds.min.y).toBeCloseTo(0, 2);
    expect(bounds.max.y).toBeGreaterThan(55);
    expect(bounds.max.y).toBeLessThan(70);
    expect(Math.abs(bounds.min.x + bounds.max.x)).toBeLessThan(0.05);
    expect(Math.abs(bounds.min.z + bounds.max.z)).toBeLessThan(0.05);
    expect(bounds.max.x - bounds.min.x).toBeLessThanOrEqual(22);
  });

  it("uses emissive accents for the brand lighting", async () => {
    const gltf = await parse(readFileSync(file));
    const accent = meshes(gltf.scene)
      .map((mesh) => mesh.material as MeshStandardMaterial)
      .find((material) => material.name === "CA_AccentBlue");
    expect(accent?.emissive.getHex()).not.toBe(0x000000);
    expect(accent?.emissiveIntensity).toBeGreaterThan(1);
  });
});

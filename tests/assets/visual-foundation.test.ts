import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Box3, Vector3, type Mesh, type MeshStandardMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

const bytes = readFileSync(new URL("../../assets-src/blender/reference/west-portal.glb", import.meta.url));
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
const gltf = await new GLTFLoader().parseAsync(buffer, "");
const meshes = gltf.scene.children as Mesh[];

describe("West Portal reference", () => {
  it("loads offline as a single static selection outside the gameplay registry", () => {
    expect(Object.values(MODEL_ASSETS).some(({ path }) => path.includes("west-portal"))).toBe(false);
    expect(bytes.readUInt32LE(8)).toBe(bytes.length);
    expect(bytes.length).toBeLessThanOrEqual(3_000_000);
    expect(gltf.scenes).toHaveLength(1);
    expect(gltf.cameras).toHaveLength(0);
    expect(gltf.animations).toHaveLength(0);
    expect(meshes.length).toBeLessThanOrEqual(20);
    expect(meshes.every((m) => m.isMesh && m.name.startsWith("Portal_"))).toBe(true);
    const size = new Box3().setFromObject(gltf.scene).getSize(new Vector3());
    expect(size.x).toBeCloseTo(19);
    expect(size.y).toBeGreaterThan(5);
    expect(size.y).toBeLessThan(7);
    expect(size.z).toBeCloseTo(13.19);
  });

  it("retains finite UVs, unit normals and nondegenerate indexed triangles", () => {
    let triangles = 0;
    const a = new Vector3(), b = new Vector3(), c = new Vector3();
    for (const { geometry } of meshes) {
      const { position, normal, uv } = geometry.attributes;
      if (!position || !normal || !uv || !geometry.index) throw new Error("Missing indexed geometry or attributes");
      expect(uv.count).toBe(position.count);
      expect(normal.count).toBe(position.count);
      expect(uv.array.every(Number.isFinite)).toBe(true);
      let badNormals = 0, invalidFaces = 0;
      for (let i = 0; i < normal.count; i++) {
        if (!(Math.abs(a.fromBufferAttribute(normal, i).length() - 1) < 0.01)) badNormals++;
      }
      const index = geometry.index;
      triangles += index.count / 3;
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(position, index.getX(i));
        b.fromBufferAttribute(position, index.getX(i + 1));
        c.fromBufferAttribute(position, index.getX(i + 2));
        if (!(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-19)) invalidFaces++;
      }
      expect(badNormals).toBe(0);
      expect(invalidFaces).toBe(0);
    }
    expect(triangles).toBeLessThanOrEqual(60_000);
  });

  it("batches one primitive per PBR finish and preserves glass and sign emission", () => {
    const materials = new Map(meshes.map((m) => {
      const material = m.material as MeshStandardMaterial;
      expect(material.isMeshStandardMaterial).toBe(true);
      expect(material.name).toBe(m.name.replace("Portal_", "CA_P1_"));
      return [material.name, material];
    }));
    expect(materials.size).toBe(meshes.length);
    expect(materials.get("CA_P1_Glass")?.opacity).toBeCloseTo(0.36);
    expect(materials.get("CA_P1_Glass")?.transparent).toBe(true);
    expect(materials.get("CA_P1_Metal")?.metalness).toBe(1);
    expect(materials.get("CA_P1_Sign")?.emissiveIntensity).toBeGreaterThan(1);
  });
});

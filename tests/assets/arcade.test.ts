import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

describe("Arcade delivery", () => {
  const models = Object.values(MODEL_ASSETS).filter((model) => model.path.startsWith("assets/3d/arcade/"));

  it("registers eight landmarks, six settings and both instanced kits once", () => {
    expect(models).toHaveLength(16);
    expect(new Set(models.map((model) => model.path)).size).toBe(16);
  });

  it.each(models)("$id stays self-contained and within its original limits", (model) => {
    const data = readFileSync(path.resolve(import.meta.dirname, "../../public", model.path));
    expect(data.byteLength).toBeLessThanOrEqual(model.maxBytes);
    const gltf = JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
    expect(gltf.extensionsUsed).toContain("EXT_meshopt_compression");
    expect(gltf.images ?? []).toHaveLength(0);
    expect(gltf.animations ?? []).toHaveLength(0);
    let triangles = 0;
    for (const mesh of gltf.meshes) {
      for (const primitive of mesh.primitives) {
        const { POSITION, NORMAL, TEXCOORD_0 } = primitive.attributes;
        expect(gltf.accessors[NORMAL].count).toBe(gltf.accessors[POSITION].count);
        expect(gltf.accessors[TEXCOORD_0].count).toBe(gltf.accessors[POSITION].count);
        triangles += gltf.accessors[primitive.indices].count / 3;
      }
    }
    expect(triangles).toBeGreaterThan(0);
    expect(triangles).toBeLessThanOrEqual(model.maxTriangles);
  });
});

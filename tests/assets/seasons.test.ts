import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Mesh, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import type { SeasonPiece } from "../../src/features/world/climate/seasonal/layout";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

const asset = MODEL_ASSETS.seasons;
const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
const meshes = new Map<string, Mesh>();
gltf.scene.traverse((o) => o instanceof Mesh && meshes.set(o.name, o));
const triangles = (mesh: Mesh) => (mesh.geometry.index?.count ?? mesh.geometry.attributes.position!.count) / 3;

const PIECES: Record<SeasonPiece, true> = {
  birch: true, "birch-gold": true, "birch-amber": true, "birch-bare": true, "birch-snow": true, cherry: true, "bush-snow": true,
  "flower-red": true, "flower-yellow": true, "flower-violet": true, "christmas-tree": true, "holiday-lights": true, present: true, snowman: true, snowflake: true,
};

describe("seasons.glb", () => {
  it("stays within its budget and names the authors who ask for it", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect([...meshes.values()].reduce((sum, m) => sum + triangles(m), 0)).toBeLessThanOrEqual(asset.maxTriangles);
    expect((gltf.asset as { copyright?: string }).copyright).toMatch(/CC BY 3\.0/);
  });

  it("has exactly the pieces the city places, all with the same attributes for one batch", () => {
    expect([...meshes.keys()].sort()).toEqual(Object.keys(PIECES).sort());
    for (const { geometry, name } of meshes.values()) {
      expect(Object.keys(geometry.attributes).sort(), name).toEqual(["color", "normal", "position"]);
      expect(geometry.attributes.color!.itemSize, name).toBe(4);
    }
  });

  it("is self-contained: no textures and no address to load from", () => {
    const json = JSON.stringify(gltf.parser.json);
    expect(gltf.parser.json).not.toHaveProperty("images");
    expect(json).not.toContain('"uri"');
  });

  it("stands on the ground", () => {
    for (const piece of ["birch", "cherry", "christmas-tree", "present", "snowman", "flower-red"]) {
      const box = new Box3().setFromObject(meshes.get(piece)!);
      expect(Math.abs(box.min.y), piece).toBeLessThan(0.05);
      expect(box.getSize(new Vector3()).y, piece).toBeGreaterThan(0.1);
    }
  });
});

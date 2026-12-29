import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Mesh, type MeshStandardMaterial, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { hangsOrLies, isHomeFurniture, pieceSize } from "../../src/features/interiors/pieceSizes";
import { INTERIORS } from "../../src/features/interiors/plans";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

async function load(file: Buffer) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  // Node has no image decoder: the pictures are not needed here.
  loader.register((parser) => ({ name: "no-textures", beforeRoot: () => { parser.loadTextureImage = () => Promise.resolve(null as never); return null; } }));
  return loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, "");
}
const meshesOf = (root: Object3D) => {
  const meshes: Mesh[] = [];
  root.traverse((o) => o instanceof Mesh && meshes.push(o));
  return meshes;
};
const triangles = (m: Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position!.count) / 3;

import { FURNITURE } from "../../backend/src/config/homes";

const MINE = /^(starterHome|homeFurniture)$/;

describe("the furniture of the homes", async () => {
  const asset = MODEL_ASSETS.homeFurniture;
  const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
  const gltf = await load(file);
  gltf.scene.updateMatrixWorld(true);

  it("stays within its budget and names its author", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(meshesOf(gltf.scene).reduce((sum, m) => sum + triangles(m), 0)).toBeLessThanOrEqual(asset.maxTriangles);
    expect((gltf.asset as { copyright?: string }).copyright).toMatch(/^CodeArena.*home_furniture/);
  });

  it("has everything that can be bought, and every piece of the homes that the first file lacks", () => {
    const pieces = [...FURNITURE.map((f) => f.code), ...Object.values(INTERIORS).filter((p) => p.extra).flatMap((p) => p.furniture.map((f) => f.piece)).filter(isHomeFurniture)];
    for (const piece of new Set(pieces)) {
      expect(isHomeFurniture(piece), piece).toBe(true);
      const box = new Box3().setFromObject(gltf.scene.getObjectByName(piece)!);
      if (hangsOrLies(piece)) continue;
      const [w, h, d] = pieceSize("homeFurniture", piece)!;
      expect(box.min.y, piece).toBeCloseTo(0, 1);
      expect(Math.abs(box.max.y - h), piece).toBeLessThan(0.12);
      // Leaves and arms may be brushed past, and one walks under the shade of the arc lamp.
      if (/^(monstera|olive-tree|arc-lamp)$|chair$/.test(piece)) continue;
      expect(Math.abs(box.max.x - box.min.x - w), piece).toBeLessThan(0.1);
      expect(Math.abs(box.max.z - box.min.z - d), piece).toBeLessThan(0.1);
    }
  });
});

describe.each(Object.values(INTERIORS))("the furniture file of $id", async (plan) => {
  const asset = MODEL_ASSETS[plan.asset];
  const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
  const gltf = await load(file);
  gltf.scene.updateMatrixWorld(true);

  it("stays within its budget and names its authors", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(meshesOf(gltf.scene).reduce((sum, m) => sum + triangles(m), 0)).toBeLessThanOrEqual(asset.maxTriangles);
    expect((gltf.asset as { copyright?: string }).copyright).toMatch(MINE.test(plan.asset) ? /^CodeArena/ : /Poly Haven.*CC0/);
  });

  it("has every piece and surface the plan uses", () => {
    for (const { piece } of plan.furniture.filter((p) => !isHomeFurniture(p.piece))) expect(gltf.scene.getObjectByName(piece), piece).toBeDefined();
    for (const { map } of Object.values(plan.surfaces)) {
      if (map) expect(gltf.scene.getObjectByName(`surface:${map}`) ?? gltf.scene.getObjectByName(`surface${map}`), map).toBeDefined();
    }
  });

  it("agrees with the sizes the collision uses", () => {
    for (const piece of new Set(plan.furniture.filter((p) => !p.y && !isHomeFurniture(p.piece)).map((p) => p.piece))) {
      const box = new Box3().setFromObject(gltf.scene.getObjectByName(piece)!);
      const [w, h, d] = pieceSize(plan.asset, piece)!;
      expect(box.min.y, piece).toBeCloseTo(0, 1);
      expect(Math.abs(box.max.y - h), piece).toBeLessThan(0.12);
      if (piece.endsWith("plant") || piece.endsWith("chair")) continue; // leaves and arms may be brushed past
      expect(Math.abs(box.max.x - box.min.x - w), piece).toBeLessThan(0.1);
      expect(Math.abs(box.max.z - box.min.z - d), piece).toBeLessThan(0.1);
    }
  });

  it("keeps lit bulbs on their own material", () => {
    expect(meshesOf(gltf.scene).some((m) => (m.material as MeshStandardMaterial).name === "OF_Glow")).toBe(true);
  });
});

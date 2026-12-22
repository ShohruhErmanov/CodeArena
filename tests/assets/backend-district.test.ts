import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Mesh, Vector3, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { buildBackendBatches, type BackendMaterials } from "../../src/features/world/backend/backendBatches";
import { BACKEND_BUILDINGS, BACKEND_PROPS, PIECE_SIZE, type BackendPiece } from "../../src/features/world/config/backendDistrict";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import { MeshBasicMaterial, MeshStandardMaterial } from "three";

const asset = MODEL_ASSETS.backendDistrict;
const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
gltf.scene.updateMatrixWorld(true);
const PIECES = Object.keys(PIECE_SIZE) as BackendPiece[];

const meshesOf = (root: Object3D) => {
  const meshes: Mesh[] = [];
  root.traverse((o) => o instanceof Mesh && meshes.push(o));
  return meshes;
};
const triangles = (m: Mesh) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position!.count) / 3;

describe("backend-district.glb", () => {
  it("stays within its budget and credits its authors", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(meshesOf(gltf.scene).reduce((sum, m) => sum + triangles(m), 0)).toBeLessThanOrEqual(asset.maxTriangles);
    expect((gltf.asset as { copyright?: string }).copyright).toMatch(/Kenney.*Quaternius.*CC0 1\.0/);
  });

  it("has every piece the layout places, standing on the ground, centred, at the size the layout expects", () => {
    for (const piece of PIECES) {
      const node = gltf.scene.getObjectByName(piece);
      expect(node, piece).toBeDefined();
      const box = new Box3().setFromObject(node!);
      const [w, h, d] = PIECE_SIZE[piece];
      expect(box.max.x - box.min.x, piece).toBeCloseTo(w, 1);
      expect(box.max.y - box.min.y, piece).toBeCloseTo(h, 1);
      expect(box.max.z - box.min.z, piece).toBeCloseTo(d, 1);
      expect(box.min.y, piece).toBeCloseTo(0, 1);
      expect((box.min.x + box.max.x) / 2, piece).toBeCloseTo(0, 1);
      expect((box.min.z + box.max.z) / 2, piece).toBeCloseTo(0, 1);
    }
  });

  it("uses only the three shared materials and no textures", () => {
    for (const mesh of meshesOf(gltf.scene)) {
      const material = mesh.material as MeshStandardMaterial;
      expect(["BK_Body", "BK_Glass", "BK_Glow"]).toContain(material.name);
      expect(material.map).toBeNull();
      if (material.name === "BK_Body") expect(mesh.geometry.attributes.color, mesh.name).toBeDefined();
    }
  });

  it("draws the whole district in a handful of merged meshes, with the Node.js Building's windows green", () => {
    const materials: BackendMaterials = { BK_Body: new MeshStandardMaterial(), BK_Glass: new MeshStandardMaterial(), BK_Glow: new MeshBasicMaterial() };
    const buildings = buildBackendBatches(gltf.scene, BACKEND_BUILDINGS, materials, "b");
    const props = buildBackendBatches(gltf.scene, BACKEND_PROPS, materials, "p");
    // One mesh per surface the group uses: furniture has no glass.
    expect(buildings.meshes.map((m) => m.name)).toEqual(["b-BK_Body", "b-BK_Glass", "b-BK_Glow"]);
    expect(props.meshes.map((m) => m.name)).toEqual(["p-BK_Body", "p-BK_Glow"]);
    // Every piece lands where the layout puts it: the merged bodies cover the placements' footprints.
    const body = new Box3().setFromBufferAttribute(buildings.meshes[0]!.geometry.getAttribute("position") as never);
    for (const b of BACKEND_BUILDINGS) expect(body.containsPoint(new Vector3(b.x, b.height / 2, b.z)), b.piece).toBe(true);
    expect(body.max.y).toBeCloseTo(Math.max(...BACKEND_BUILDINGS.map((b) => b.height)), 0);
    const glass = buildings.meshes.find((m) => m.name === "b-BK_Glass")!.geometry;
    const tower = BACKEND_BUILDINGS[0]!;
    const position = glass.getAttribute("position");
    const color = glass.getAttribute("color");
    let green = 0;
    for (let i = 0; i < position.count; i += 1) {
      if (Math.hypot(position.getX(i) - tower.x, position.getZ(i) - tower.z) > 8) continue;
      expect(color.getY(i)).toBeGreaterThan(color.getZ(i));
      green += 1;
    }
    expect(green).toBeGreaterThan(0);
    buildings.dispose();
    props.dispose();
  });
});

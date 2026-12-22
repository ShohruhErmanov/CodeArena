import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { Box3, Mesh, type Material, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { beforeAll, describe, expect, it } from "vitest";
import { frontendKitPieces, frontendKitPlacements, KIT_WIDTH } from "../../src/features/frontend-city/config/kitPlacements";
import { BUILDING, CONSOLE, LESSON_PLOTS } from "../../src/features/frontend-city/config/layout";
import { readKitPieces } from "../../src/three/kit/kitBatches";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import { isLibraryMaterial } from "../../src/three/materials/materialLibrary";

const ROOT = path.resolve(import.meta.dirname, "../..");
const asset = MODEL_ASSETS.frontendCity;

function load(): Promise<GLTF> {
  const buffer = readFileSync(path.join(ROOT, "public", asset.path));
  const bytes = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes, "", resolve, reject));
}

function triangles(root: Object3D): number {
  let count = 0;
  root.traverse((o) => {
    if (o instanceof Mesh) count += (o.geometry.index?.count ?? o.geometry.getAttribute("position").count) / 3;
  });
  return count;
}

describe("frontend-city.glb", () => {
  let scene: Object3D;
  beforeAll(async () => {
    scene = (await load()).scene;
    scene.updateMatrixWorld(true);
  });

  it("stays within its registry budget", () => {
    expect(statSync(path.join(ROOT, "public", asset.path)).size).toBeLessThanOrEqual(asset.maxBytes);
    expect(triangles(scene)).toBeLessThanOrEqual(asset.maxTriangles);
  });

  it("has every piece every quality tier places, in library materials", () => {
    for (const tier of ["low", "medium", "high"] as const) {
      const parts = readKitPieces(scene, frontendKitPieces(tier));
      for (const [piece, list] of parts) expect(list.length, piece).toBeGreaterThan(0);
    }
    const materials = new Set<string>();
    scene.traverse((o) => {
      if (o instanceof Mesh) materials.add((o.material as Material).name);
    });
    expect([...materials].filter((n) => !isLibraryMaterial(n))).toEqual([]);
  });

  it("has the beacon parts the challenge objects are drawn from", () => {
    for (const name of ["FE_Crystal", "FE_Lock", "FE_Ring"]) expect(scene.getObjectByName(name), name).toBeInstanceOf(Mesh);
  });

  it("models buildings at the size the layout stacks them", () => {
    for (const style of ["html", "css", "javascript"]) {
      const base = new Box3().setFromObject(scene.getObjectByName(`FE_Far_Base_${style}`)!, true);
      expect(base.max.x - base.min.x).toBeCloseTo(KIT_WIDTH, 0);
      expect(base.max.y).toBeCloseTo(BUILDING.base, 1);
      const storey = new Box3().setFromObject(scene.getObjectByName(`FE_Far_Storey_${style}`)!, true);
      expect(storey.max.y).toBeCloseTo(BUILDING.storey, 1);
    }
    const console = new Box3().setFromObject(scene.getObjectByName("FE_Console")!, true);
    expect(console.max.x - console.min.x).toBeCloseTo(CONSOLE.length, 1);
  });

  it("places a base, its storeys, a roof and a console for every lesson", () => {
    const placements = frontendKitPlacements("high");
    expect(placements.filter((p) => p.piece === "FE_Console")).toHaveLength(LESSON_PLOTS.length);
    expect(placements.filter((p) => p.piece.startsWith("FE_Base_"))).toHaveLength(LESSON_PLOTS.length);
    expect(placements.filter((p) => p.piece.startsWith("FE_Storey_"))).toHaveLength(LESSON_PLOTS.reduce((n, p) => n + p.storeys, 0));
  });
});

describe("FRONTEND city stays read-only", () => {
  it("never submits a solution: no city code calls the submission endpoint", () => {
    const dir = path.join(ROOT, "src/features/frontend-city");
    const files: string[] = [];
    const walk = (d: string) => {
      for (const name of readdirSync(d)) {
        const full = path.join(d, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) files.push(full);
      }
    };
    walk(dir);
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/practiceApi\.submit|\/submissions|method:\s*["']POST/);
    }
  });
});

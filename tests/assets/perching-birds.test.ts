import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Matrix4, Vector3, type BufferAttribute, type Mesh, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { readPiece } from "../../src/features/world/climate/seasonal/seasonBatch";
import perches from "../../src/features/world/birds/perches.json";
import { SPECIES, type PerchingBird } from "../../src/features/world/birds/perching";
import { jointsOf, PerchingBatch, RIGS } from "../../src/features/world/birds/perchingBatch";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

const asset = MODEL_ASSETS.perchingBirds;
const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
scene.updateMatrixWorld(true);
const NAMES = { pigeon: "Pigeon", crow: "Crow", gull: "Gull" } as const;
const boxOf = (name: string) => new Box3().setFromBufferAttribute(readPiece(scene as Object3D, name).attributes.position as BufferAttribute);

describe("perching-birds.glb", () => {
  it("stays within its budget", () => {
    let triangles = 0;
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) triangles += (o as Mesh).geometry.index!.count / 3;
    });
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(triangles).toBeLessThanOrEqual(asset.maxTriangles);
  });

  it.each(SPECIES)("has a %s that stands on its feet and one that flies, of a natural size", (species) => {
    const standing = boxOf(`${NAMES[species]}_Stand`);
    const flying = boxOf(`${NAMES[species]}_Fly`);
    expect(Math.abs(standing.min.y)).toBeLessThan(0.01);
    expect(standing.max.y).toBeGreaterThan(0.3);
    expect(standing.max.y).toBeLessThan(0.65);
    expect(flying.max.x - flying.min.x).toBeGreaterThan(0.7);
    expect(flying.max.x - flying.min.x).toBeLessThan(1.4);
    expect(RIGS[species].elbow + RIGS[species].shoulder).toBeLessThan(flying.max.x);
  });

  it.each(SPECIES)("moves the head of the %s with its neck and both of its legs, and leaves the body alone", (species) => {
    const positions = readPiece(scene as Object3D, `${NAMES[species]}_Stand`).attributes.position as BufferAttribute;
    const joints = jointsOf(positions, RIGS[species]);
    const top = boxOf(`${NAMES[species]}_Stand`).max.y;
    const legs = new Set<number>();
    let still = 0;
    for (let i = 0; i < positions.count; i += 1) {
      const [neck, leg] = [joints[i * 2]!, joints[i * 2 + 1]!];
      legs.add(leg);
      if (positions.getY(i) > top - 0.03) expect(neck).toBe(1);
      if (neck === 0 && leg === 0) still += 1;
    }
    expect(legs).toContain(-1);
    expect(legs).toContain(1);
    expect(still / positions.count).toBeGreaterThan(0.15);
  });
});

describe("PerchingBatch", () => {
  const bird = (over: Partial<PerchingBird>) => ({ species: "crow", x: 0, y: 2, z: 0, heading: 0, pitch: 0, bank: 0, spread: 0, flapPhase: 0, flapEffort: 0, headTurn: 0, dip: 0, stride: 0, striding: 0, tint: 1, age: 0, at: { kind: "roof", bends: 0 }, goal: null, ...over }) as PerchingBird;

  it("draws each bird once, on its feet or on its wings, and none that is too far away", () => {
    const batch = new PerchingBatch(scene, 5, 100, false);
    batch.update([bird({}), bird({ x: 3, spread: 1, at: null }), bird({ species: "gull" }), bird({ x: 500 })], new Vector3());
    expect(batch.meshes.map((m) => [m.name, m.count])).toEqual([
      ["bird-Pigeon_Stand", 0], ["bird-Pigeon_Fly", 0], ["bird-Crow_Stand", 1], ["bird-Crow_Fly", 1], ["bird-Gull_Stand", 1], ["bird-Gull_Fly", 0],
    ]);
    const matrix = new Matrix4();
    batch.meshes[2]!.getMatrixAt(0, matrix);
    // The feet are exactly on the perch.
    expect(new Vector3().setFromMatrixPosition(matrix).toArray()).toEqual([0, 2, 0]);
    batch.dispose();
  });
});

describe("perches.json", () => {
  it("lists places with at least one free way out", () => {
    for (const [piece, list] of Object.entries(perches)) {
      expect(list.length, piece).toBeGreaterThan(0);
      for (const [, y, , , ways] of list as unknown as [number, number, number, number, string][]) {
        expect(y).toBeGreaterThan(0.3);
        expect(ways).toMatch(/^(?=.*[012])[-012]{16}$/);
      }
    }
  });
});

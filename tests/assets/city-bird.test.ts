import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Matrix4, Mesh, Vector3, type MeshStandardMaterial } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { BirdBatch, wingWeights } from "../../src/features/world/birds/birdBatch";
import type { Bird } from "../../src/features/world/birds/bird";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

const asset = MODEL_ASSETS.cityBird;
const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
gltf.scene.updateMatrixWorld(true);
const bird = gltf.scene.getObjectByProperty("isMesh", true) as Mesh;

/** Bounds of the model with one frame of the wing beat applied. */
function boundsOfFrame(frame: number): Box3 {
  const weights = bird.morphTargetInfluences!.map((_, i) => (i === frame ? 1 : 0));
  const posed = new Mesh(bird.geometry, bird.material);
  posed.morphTargetInfluences = weights;
  const box = new Box3();
  const point = new Vector3();
  for (let i = 0; i < bird.geometry.attributes.position!.count; i += 1) box.expandByPoint(posed.getVertexPosition(i, point).applyMatrix4(bird.matrixWorld));
  return box;
}

describe("city-bird.glb", () => {
  it("stays within its budget and carries its credit", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(bird.geometry.index!.count / 3).toBeLessThanOrEqual(asset.maxTriangles);
    expect((gltf.asset as { copyright?: string }).copyright).toMatch(/Google Data Arts Team, CC BY 3\.0/);
  });

  it("is one mesh with one untextured material and a wing beat", () => {
    const meshes: Mesh[] = [];
    gltf.scene.traverse((o) => o instanceof Mesh && meshes.push(o));
    expect(meshes).toHaveLength(1);
    const material = bird.material as MeshStandardMaterial;
    expect(material.name).toBe("CA_Bird");
    expect(material.map).toBeNull();
    expect(material.vertexColors).toBe(true);
    expect(gltf.animations.map((a) => a.name)).toEqual(["Flap"]);
    expect(bird.morphTargetInfluences).toHaveLength(13);
  });

  it("has the size of a stork and stretches its wings flat in the glide frame", () => {
    const glide = boundsOfFrame(0).getSize(new Vector3());
    expect(glide.x).toBeGreaterThan(1.8);
    expect(glide.x).toBeLessThan(2.2);
    expect(glide.y).toBeLessThan(0.4);
    expect(boundsOfFrame(4).max.y).toBeGreaterThan(0.6); // wings up
    expect(boundsOfFrame(10).min.y).toBeLessThan(-0.45); // wings down
  });
});

describe("bird batch", () => {
  it("blends the wing beat without a seam and always to a whole pose", () => {
    const weights = new Array<number>(13).fill(0);
    for (const effort of [0, 0.4, 1]) {
      for (let phase = 0; phase < 1; phase += 0.01) {
        wingWeights(weights, phase, effort);
        expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
      }
    }
    wingWeights(weights, 0.4, 0);
    expect(weights[0]).toBe(1);
    wingWeights(weights, 0.9999, 1);
    expect(weights[0]).toBeCloseTo(1, 1);
  });

  it("puts every bird where it flies, nose first, inner wing down", () => {
    const first: Bird = {
      x: 40, y: 25, z: -60, heading: 2.1, speed: 9, cruise: 9, climb: 0, bank: 0.5, flapPhase: 0.3, flapRate: 2, flapEffort: 1,
      beating: true, phaseLeft: 1, age: 0, target: { x: 0, z: 0, above: 5 },
    };
    const batch = new BirdBatch(gltf.scene, 2);
    batch.update([first, { ...first, x: 0 }]);
    expect(batch.mesh.count).toBe(2);
    const matrix = new Matrix4();
    batch.mesh.getMatrixAt(0, matrix);
    matrix.multiply(bird.matrixWorld.clone().invert());
    const origin = new Vector3().applyMatrix4(matrix);
    expect(origin.distanceTo(new Vector3(first.x, first.y, first.z))).toBeLessThan(0.01);
    const nose = new Vector3(0, 0, 1).applyMatrix4(matrix).sub(origin).normalize();
    expect(nose.x).toBeCloseTo(Math.sin(first.heading));
    expect(nose.z).toBeCloseTo(Math.cos(first.heading));
    // A growing heading turns towards the bird's own +x side.
    expect(new Vector3(1, 0, 0).applyMatrix4(matrix).y).toBeLessThan(first.y);
    batch.dispose();
  });
});

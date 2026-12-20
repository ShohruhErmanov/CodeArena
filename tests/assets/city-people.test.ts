import { readFileSync } from "node:fs";
import path from "node:path";
import { AnimationMixer, Matrix4, SkinnedMesh, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { createLook, GESTURE_SECONDS, MODELS, STRIDE } from "../../src/features/world/people/look";
import { PeopleBatch } from "../../src/features/world/people/peopleBatch";
import type { Person } from "../../src/features/world/people/person";
import { bakePoses, poseRow } from "../../src/features/world/people/poses";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";

const asset = MODEL_ASSETS.cityPeople;
const file = readFileSync(path.resolve(import.meta.dirname, "../../public", asset.path));
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
const meshes: SkinnedMesh[] = [];
gltf.scene.traverse((o) => o instanceof SkinnedMesh && meshes.push(o));
const triangles = (mesh: SkinnedMesh) => mesh.geometry.index!.count / 3;

describe("city-people.glb", () => {
  it("stays within its budget and carries its credit", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(meshes.reduce((sum, m) => sum + triangles(m), 0)).toBeLessThanOrEqual(asset.maxTriangles);
    expect((gltf.asset as { copyright?: string }).copyright).toMatch(/Quaternius.*CC BY 3\.0/);
  });

  it("has every character near by and from afar, on one bind pose per rig", () => {
    expect(meshes.map((m) => m.name).sort()).toEqual(MODELS.flatMap(({ model }) => [model, `${model}_Far`]).sort());
    for (const { model, rig } of MODELS) {
      const near = meshes.find((m) => m.name === model)!;
      const far = meshes.find((m) => m.name === `${model}_Far`)!;
      const first = meshes.find((m) => m.name.startsWith(`${rig}_`))!;
      expect(triangles(near)).toBeLessThanOrEqual(2600);
      expect(triangles(far)).toBeLessThanOrEqual(420);
      for (const mesh of [near, far]) {
        expect(mesh.skeleton.bones).toEqual(first.skeleton.bones);
        mesh.skeleton.boneInverses.forEach((m, i) => expect(m.elements).toEqual(first.skeleton.boneInverses[i]!.elements));
      }
      const size = near.geometry.boundingBox ?? (near.geometry.computeBoundingBox(), near.geometry.boundingBox!);
      expect(size.max.y - size.min.y).toBeGreaterThan(1.7);
      expect(size.max.y - size.min.y).toBeLessThan(2);
    }
  });

  it("has the clips the code expects, and the stride that keeps feet from sliding", () => {
    for (const rig of ["Man", "Woman"] as const) {
      const clip = (name: string) => gltf.animations.find((a) => a.name === `${rig}_${name}`)!;
      expect(clip("Wave").duration).toBeCloseTo(GESTURE_SECONDS[rig].Wave, 2);
      expect(clip("Talk").duration).toBeCloseTo(GESTURE_SECONDS[rig].Talk, 2);
      const mixer = new AnimationMixer(gltf.scene);
      mixer.clipAction(clip("Walk")).play();
      const foot = gltf.scene.getObjectByName(`${rig}_FootL`)!;
      const { duration } = clip("Walk");
      const path = Array.from({ length: 60 }, (_, i) => {
        mixer.setTime((i / 60) * duration);
        gltf.scene.updateMatrixWorld(true);
        return foot.getWorldPosition(new Vector3());
      });
      mixer.stopAllAction();
      const floor = Math.min(...path.map((p) => p.y));
      // Speed of the foot over the ground while it carries the body.
      const speeds = path.flatMap((p, i) => (p.y < floor + 0.02 ? [(p.z - path[(i + 1) % 60]!.z) / (duration / 60)] : [])).sort((a, b) => a - b);
      expect((speeds[Math.floor(speeds.length / 2)]! * duration) / STRIDE[rig]).toBeCloseTo(1, 1);
    }
  });
});

const person = (look: Person["look"], change: Partial<Person>): Person => ({
  id: 0, look, x: 0, z: 0, vx: 0, vz: 0, heading: 0, cruise: 1.3, pace: 0, gait: 0, moving: 0, idle: 0, gesture: null, gestureTime: 0, gestureWeight: 0,
  opacity: 1, activity: "walk", left: 0, goal: null, exit: null, leader: null, followers: [], side: 0, partner: null, standX: 0, standZ: 0, faceX: 0, faceZ: 0,
  reserved: 0, aimX: 0, aimZ: 0, aimArrives: false, aimAge: 0, lane: 0, markX: 0, markZ: 0, markAge: 0, stuck: 0, ...change,
});

describe("people batch", () => {
  it("bakes loops without a seam", () => {
    const { texture, clips } = bakePoses(gltf.scene, gltf.animations);
    const { data, width } = texture.image as { data: Uint16Array; width: number };
    const row = (index: number) => Array.from(data.slice(index * width * 4, (index + 1) * width * 4));
    for (const rig of ["Man", "Woman"] as const) {
      const { Walk } = clips[rig];
      expect(row(poseRow(Walk, 1))).toEqual(row(poseRow(Walk, 0)));
      expect(row(poseRow(Walk, 0.5) | 0)).not.toEqual(row(poseRow(Walk, 0)));
    }
    texture.dispose();
  });

  it("puts people where they are, face first, simple ones far away, hidden ones nowhere", () => {
    let at = 0;
    const look = createLook(() => (at = (at + 0.37) % 1));
    const people = [person(look, { x: 3, z: 4, heading: 1.2 }), person(look, { x: 80, z: 0 }), person(look, { opacity: 0, activity: "away" })];
    const batch = new PeopleBatch(gltf.scene, gltf.animations, people, { castShadow: true, detailReach: 20, contactOpacity: 0.4, groundAt: () => 0.12 });
    batch.update(people, new Vector3(0, 2, 0), 0.016);
    const matrix = new Matrix4();
    batch.mesh.getMatrixAt(0, matrix);
    const feet = new Vector3().applyMatrix4(matrix);
    expect(feet.toArray()).toEqual([3, expect.closeTo(0.12), 4]);
    const face = new Vector3(0, 0, 1).transformDirection(matrix);
    expect(face.x).toBeCloseTo(Math.sin(1.2));
    expect(face.z).toBeCloseTo(Math.cos(1.2));
    expect(batch.mesh.getGeometryIdAt(0)).not.toBe(batch.mesh.getGeometryIdAt(1));
    expect([0, 1, 2].map((i) => batch.mesh.getVisibleAt(i))).toEqual([true, true, false]);
    batch.dispose();
  });
});

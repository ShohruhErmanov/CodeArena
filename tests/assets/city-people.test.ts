import { readFileSync } from "node:fs";
import path from "node:path";
import { AnimationMixer, Matrix4, SkinnedMesh, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { createLook, GESTURE_SECONDS, MODELS, RUN_STRIDE, STRIDE } from "../../src/features/world/people/look";
import { PeopleBatch } from "../../src/features/world/people/peopleBatch";
import type { Person } from "../../src/features/world/people/person";
import { createAlert, MOVE_SECONDS, react } from "../../src/features/world/people/reactions";
import { bakePoses, poseRow } from "../../src/features/world/people/poses";
import { KEYBOARD_REACH, SEATED_CLIPS, sitDown } from "../../src/features/world/people/seated";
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
      // With the bobble of the winter hat.
      expect(size.max.y - size.min.y).toBeLessThan(2.1);
    }
  });

  it("has the clips the code expects, and the stride that keeps feet from sliding", () => {
    for (const rig of ["Man", "Woman"] as const) {
      const clip = (name: string) => gltf.animations.find((a) => a.name === `${rig}_${name}`)!;
      expect(clip("Wave").duration).toBeCloseTo(GESTURE_SECONDS[rig].Wave, 2);
      expect(clip("Talk").duration).toBeCloseTo(GESTURE_SECONDS[rig].Talk, 2);
      for (const move of ["Stumble", "Fall", "Tumble"] as const) expect(clip(move).duration, move).toBeCloseTo(MOVE_SECONDS[rig][move], 2);
      for (const [name, stride] of [["Walk", STRIDE[rig]], ["Run", RUN_STRIDE[rig]]] as const) {
        const mixer = new AnimationMixer(gltf.scene);
        mixer.clipAction(clip(name)).play();
        const foot = gltf.scene.getObjectByName(`${rig}_FootL`)!;
        const { duration } = clip(name);
        const path = Array.from({ length: 60 }, (_, i) => {
          mixer.setTime((i / 60) * duration);
          gltf.scene.updateMatrixWorld(true);
          return foot.getWorldPosition(new Vector3());
        });
        mixer.stopAllAction();
        const floor = Math.min(...path.map((p) => p.y));
        // Speed of the foot over the ground while it carries the body.
        const speeds = path.flatMap((p, i) => (p.y < floor + 0.02 ? [(p.z - path[(i + 1) % 60]!.z) / (duration / 60)] : [])).sort((a, b) => a - b);
        expect((speeds[Math.floor(speeds.length / 2)]! * duration) / stride, `${rig} ${name}`).toBeCloseTo(1, 1);
      }
    }
  });
});

const person = (look: Person["look"], change: Partial<Person>): Person => ({
  id: 0, look, x: 0, z: 0, vx: 0, vz: 0, heading: 0, cruise: 1.3, pace: 0, gait: 0, moving: 0, idle: 0, gesture: null, gestureTime: 0, gestureWeight: 0,
  opacity: 1, activity: "walk", left: 0, goal: null, exit: null, leader: null, followers: [], side: 0, partner: null, standX: 0, standZ: 0, faceX: 0, faceZ: 0,
  reserved: 0, aimX: 0, aimZ: 0, aimArrives: false, aimAge: 0, lane: 0, markX: 0, markZ: 0, markAge: 0, stuck: 0, alert: createAlert(0), ...change,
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

  it("bakes running and falling for the street only, and draws a fall from the walk to the ground", () => {
    expect(bakePoses(gltf.scene, gltf.animations).clips.Man.Run).toBeUndefined();
    const { clips } = bakePoses(gltf.scene, gltf.animations, false, true);
    let at = 0;
    const p = person(createLook(() => (at = (at + 0.37) % 1)), { pace: 0 });
    const batch = new PeopleBatch(gltf.scene, gltf.animations, [p], { castShadow: false, detailReach: 20, contactOpacity: 0.4, groundAt: () => 0, moves: true });
    const drawn = () => {
      batch.update([p], new Vector3(), 0.016);
      return Array.from((batch as unknown as { values: Float32Array }).values.slice(0, 3));
    };
    const { Fall, Run } = clips[p.look.rig];
    p.pace = 4;
    p.moving = 1;
    const [, run, running] = drawn();
    expect([run! >= Run!.row && run! <= Run!.row + Run!.frames, running]).toEqual([true, 1]);
    react(p.alert, "Fall", 1, null);
    p.alert.reaction!.time = MOVE_SECONDS[p.look.rig].Fall;
    const [, row, share] = drawn();
    expect(row).toBeCloseTo(Fall!.row + Fall!.frames, 1);
    expect(share).toBe(1);
    batch.dispose();
  });

  it.each([{ seat: 0.48, desk: 0.79, table: 0.75 }, { seat: 0.4, desk: 0.74, table: 0.76 }])("sits down on a seat of $seat m, feet on the floor, hands on the desk", (heights) => {
    for (const rig of ["Man", "Woman"] as const) {
      const { bones } = meshes.find((m) => m.name.startsWith(`${rig}_`))!.skeleton;
      const at = (name: string) => bones.find((b) => b.name === `${rig}_${name}`)!.getWorldPosition(new Vector3());
      const mixer = new AnimationMixer(gltf.scene);
      mixer.clipAction(gltf.animations.find((a) => a.name === `${rig}_Idle`)!).play();
      mixer.setTime(0.3);
      gltf.scene.updateMatrixWorld(true);
      const before = bones.map((b) => ({ position: b.position.clone(), quaternion: b.quaternion.clone() }));
      const count = bones.reduce((sum, b) => sum + b.children.length, 0);
      for (const clip of SEATED_CLIPS) {
        sitDown(bones, clip, 0.2, heights);
        expect(at("UpperLegL").y).toBeCloseTo(heights.seat + 0.1, 1);
        // Thighs level, knees over the feet, feet flat on the floor.
        expect(Math.abs(at("LowerLegL").y - at("UpperLegL").y)).toBeLessThan(0.15);
        expect(Math.abs(at("LowerLegL").z - at("FootL").z)).toBeLessThan(0.15);
        expect(at("FootL").y).toBeLessThan(0.06);
        for (const side of ["L", "R"]) {
          const top = clip === "Discuss" ? heights.table : heights.desk;
          expect(at(`Wrist${side}`).y).toBeGreaterThan(top + 0.03);
          expect(at(`Wrist${side}`).y).toBeLessThan(top + 0.25);
        }
        if (clip === "Type") expect(at("WristL").z).toBeCloseTo(KEYBOARD_REACH - 0.13, 1);
        bones.forEach((b, i) => {
          b.position.copy(before[i]!.position);
          b.quaternion.copy(before[i]!.quaternion);
        });
      }
      expect(bones.reduce((sum, b) => sum + b.children.length, 0)).toBe(count);
      mixer.stopAllAction();
    }
  });

  it("bakes seated clips only for a room with seats, and leaves the city's clips as they were", () => {
    const street = bakePoses(gltf.scene, gltf.animations);
    const office = bakePoses(gltf.scene, gltf.animations, { seat: 0.48, desk: 0.79, table: 0.75 });
    const rows = ({ texture }: typeof street, from: number, count: number) => {
      const { data, width } = texture.image as { data: Uint16Array; width: number };
      return Array.from(data.slice(from * width * 4, (from + count) * width * 4));
    };
    for (const rig of ["Man", "Woman"] as const) {
      expect(street.clips[rig].Type).toBeUndefined();
      for (const name of ["Walk", "Idle", "Wave", "Talk"] as const) {
        const [a, b] = [street.clips[rig][name], office.clips[rig][name]];
        expect(rows(office, b.row, b.frames + 1)).toEqual(rows(street, a.row, a.frames + 1));
      }
      const type = office.clips[rig].Type!;
      expect(rows(office, type.row, 1)).toEqual(rows(office, type.row + type.frames, 1));
      expect(rows(office, type.row, 1)).not.toEqual(rows(office, type.row + 5, 1));
    }
    street.texture.dispose();
    office.texture.dispose();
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

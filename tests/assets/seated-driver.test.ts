import { readFileSync } from "node:fs";
import path from "node:path";
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { Bone, Group, Matrix4, Vector3, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { describe, expect, it } from "vitest";
import RIGS from "../../src/features/vehicles/config/ownedCarRigs.json";
import { applyDriverPose, createPoseFrame, findDriverBones, SEAT_RECLINE, type DriverBones } from "../../src/features/vehicles/avatar/driverPose";
import { ownedCarSpec } from "../../src/features/vehicles/config/ownedCars";
import { MODEL_ASSETS, type DealerCarCode } from "../../src/three/loaders/assetRegistry";

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const avatar = await io.readBinary(readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS.playerAvatar.path)));

const at = (o: Object3D) => o.getWorldPosition(new Vector3());

/** The player's skeleton leaning back in a seat, and the highest point of the skin, both measured from the hips. */
function seated(recline: number): { bones: DriverBones; hips: Vector3; top: number } {
  const root = new Group();
  const boneOf = new Map<Node, Bone>();
  const make = (node: Node, parent: Object3D): void => {
    const bone = new Bone();
    bone.name = node.getName();
    bone.position.fromArray(node.getTranslation());
    bone.quaternion.fromArray(node.getRotation());
    bone.scale.fromArray(node.getScale());
    parent.add(bone);
    boneOf.set(node, bone);
    for (const child of node.listChildren()) make(child, bone);
  };
  for (const node of avatar.getRoot().listScenes()[0]!.listChildren()) make(node, root);
  root.updateMatrixWorld(true);
  const bones = findDriverBones(root)!;
  const hips = at(root.getObjectByName("Hips")!);
  const frame = createPoseFrame();
  frame.sit = 1;
  frame.recline = recline;
  applyDriverPose(bones, frame);
  root.updateMatrixWorld(true);

  let top = -Infinity;
  const [rest, skinned] = [new Vector3(), new Vector3()];
  for (const node of avatar.getRoot().listNodes()) {
    const skin = node.getSkin();
    if (!skin || !node.getMesh()) continue;
    const inverse = skin.getInverseBindMatrices()!;
    const matrices = skin.listJoints().map((j, i) => new Matrix4().multiplyMatrices(boneOf.get(j)!.matrixWorld, new Matrix4().fromArray(inverse.getElement(i, []))));
    for (const primitive of node.getMesh()!.listPrimitives()) {
      const [position, joints, weights] = ["POSITION", "JOINTS_0", "WEIGHTS_0"].map((name) => primitive.getAttribute(name)!);
      for (let i = 0; i < position!.getCount(); i += 1) {
        const [joint, weight] = [joints!.getElement(i, []), weights!.getElement(i, [])];
        skinned.set(0, 0, 0);
        for (let k = 0; k < 4; k += 1) if (weight[k]!) skinned.addScaledVector(rest.fromArray(position!.getElement(i, [])).applyMatrix4(matrices[joint[k]!]!), weight[k]!);
        top = Math.max(top, skinned.y);
      }
    }
  }
  return { bones, hips, top: top - hips.y };
}

describe("the driver of a car of a dealership", () => {
  for (const code of Object.keys(RIGS) as DealerCarCode[]) {
    it(`${code}: sits in the seat, under the roof, with the steering wheel within reach`, () => {
      const spec = ownedCarSpec(code, code);
      const { cabin } = RIGS[code];
      const { bones, hips, top } = seated(spec.recline ?? SEAT_RECLINE);
      expect(spec.hip[1] + top).toBeLessThan(cabin.roof - 0.01);
      // On the cushion, or pressed a little into it where the roof is low.
      expect(cabin.seat - spec.hip[1]).toBeGreaterThanOrEqual(0);
      expect(cabin.seat - spec.hip[1]).toBeLessThan(0.09);
      const shoulder = at(bones.upperArmL).sub(hips);
      const arm = at(bones.upperArmL).distanceTo(at(bones.lowerArmL)) + at(bones.lowerArmL).distanceTo(at(bones.handL));
      // The wrist rests this far before the rim (PALM_REACH in vehicleLoop.ts).
      const [, y, z] = spec.steering.pivot;
      const reach = Math.hypot(spec.steering.radius - shoulder.x, y - spec.hip[1] - shoulder.y, z - 0.085 - spec.hip[2] - shoulder.z);
      expect(reach).toBeLessThan(arm + 0.01);
      const leg = at(bones.thighL).distanceTo(at(bones.shinL)) + at(bones.shinL).distanceTo(at(bones.footL));
      expect(Math.hypot(spec.pedals.left[1] - spec.hip[1], spec.pedals.left[2] - spec.hip[2])).toBeLessThan(leg);
    });
  }
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { Box3, Matrix4, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { describe, expect, it } from "vitest";
import RIGS from "../../src/features/vehicles/config/ownedCarRigs.json";
import { ownedCarSpec } from "../../src/features/vehicles/config/ownedCars";
import { INSIDE, KIT_SIZES } from "../../src/features/world/openworld/dealerships/interior";
import { MODEL_ASSETS, type DealerCarCode } from "../../src/three/loaders/assetRegistry";

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const read = (file: string) => readFileSync(path.resolve(import.meta.dirname, "../../public", file));
type Doc = Awaited<ReturnType<typeof io.readBinary>>;

function boxOf(document: Doc, wanted: (name: string) => boolean): Box3 {
  const box = new Box3();
  for (const node of document.getRoot().listNodes()) {
    if (!node.getMesh() || !wanted(node.getName())) continue;
    const matrix = new Matrix4().fromArray(node.getWorldMatrix());
    for (const primitive of node.getMesh()!.listPrimitives()) {
      const position = primitive.getAttribute("POSITION")!;
      for (let i = 0; i < position.getCount(); i += 1) box.expandByPoint(new Vector3().fromArray(position.getElement(i, [])).applyMatrix4(matrix));
    }
  }
  return box;
}

describe("the cars that can be bought", () => {
  const codes = Object.keys(RIGS) as DealerCarCode[];
  it("are the six the dealerships show", () => {
    expect([...codes].sort()).toEqual([...INSIDE.mercedes.cars, ...INSIDE.bmw.cars].map((c) => c.piece).sort());
  });
  for (const code of codes) {
    it(`${code}: within budget, on its wheels, as large as it drives`, async () => {
      const asset = MODEL_ASSETS[`car:${code}`];
      const file = read(asset.path);
      expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
      const document = await io.readBinary(file);
      const triangles = document.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((sum, p) => sum + p.getIndices()!.getCount() / 3, 0);
      expect(triangles).toBeLessThanOrEqual(asset.maxTriangles);
      const names = document.getRoot().listNodes().map((n) => n.getName());
      const spec = ownedCarSpec(code, code);
      for (const wheel of Object.values(spec.wheels)) expect(names).toContain(wheel.node);
      // The steering wheel turns about its own middle.
      expect(names).toContain(spec.steering.node);
      const wheel = boxOf(document, (name) => name === spec.steering.node).getCenter(new Vector3());
      expect(wheel.distanceTo(new Vector3(...spec.steering.pivot))).toBeLessThan(0.06);
      const box = boxOf(document, () => true);
      const size = box.getSize(new Vector3());
      // The mirrors stand out of the body the car drives with.
      expect(size.x - spec.width).toBeGreaterThan(-0.08);
      expect(size.x - spec.width).toBeLessThan(0.4);
      expect(Math.abs(size.z - spec.length)).toBeLessThan(0.08);
      expect(Math.abs(box.min.y)).toBeLessThan(0.05);
    });
  }
});

describe("the furniture of the showrooms", () => {
  it("has the size the walls of the furniture are made for", async () => {
    const document = await io.readBinary(read(MODEL_ASSETS.officeKit.path));
    for (const [piece, size] of Object.entries(KIT_SIZES)) {
      const got = boxOf(document, (name) => name.split("__")[0] === piece).getSize(new Vector3()).toArray();
      got.forEach((value, k) => expect(Math.abs(value - size[k]!), `${piece} ${k}`).toBeLessThan(0.06));
    }
  });
});

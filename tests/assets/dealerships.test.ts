import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { Box3, Matrix4, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { describe, expect, it } from "vitest";
import SIZES from "../../src/features/world/openworld/dealerships/sizes.json";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import CREDITS from "../../src/three/loaders/dealershipCredits.json";

const root = path.resolve(import.meta.dirname, "../..");
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const FILES = {
  dealerships: ["bmw-m2", "bmw-m3-e36", "bmw-x5", "mercedes-amg-gt", "mercedes-300-sl", "mercedes-g-class"],
  dealershipChevrolet: ["chevrolet-damas", "chevrolet-cobalt", "chevrolet-onix", "chevrolet-equinox", "chevrolet-traverse"],
} as const;
const files = await Promise.all((Object.keys(FILES) as (keyof typeof FILES)[]).map(async (id) => {
  const bytes = readFileSync(path.join(root, "public", MODEL_ASSETS[id].path));
  const parts = (await io.readBinary(bytes)).getRoot().listNodes().filter((n) => n.getMesh()).map((node) => {
    const [name, finish] = node.getName().split("__");
    return { name: name!, finish, node, primitive: node.getMesh()!.listPrimitives()[0]! };
  });
  return { id, asset: MODEL_ASSETS[id], bytes, parts, cars: FILES[id] };
}));
const originals = path.join(root, "assets-src/third-party/dealerships");
const sources = JSON.parse(readFileSync(path.join(originals, "sources.json"), "utf8")) as { file: string; title: string; author: string; source: string; licence: string; sha256: string }[];

describe("the files of the dealerships", () => {
  for (const { id, asset, bytes, parts, cars } of files) {
    it(`${id}: stays within its budget`, () => {
      expect(bytes.length).toBeLessThanOrEqual(asset.maxBytes);
      expect(parts.reduce((sum, p) => sum + p.primitive.getIndices()!.getCount() / 3, 0)).toBeLessThanOrEqual(asset.maxTriangles);
    });
    it(`${id}: its cars have paint, windows to look through, and a version of fewer triangles`, () => {
      const names = new Set(parts.map((p) => p.name));
      for (const car of cars) {
        expect(names.has(`${car}-lite`), car).toBe(true);
        expect(parts.some((p) => p.name === car && p.finish === "paint"), car).toBe(true);
        const panes = parts.find((p) => p.name === car && p.finish === "window");
        expect(panes?.primitive.getMaterial()?.getAlphaMode(), car).toBe("BLEND");
      }
      for (const { name, finish, primitive } of parts) {
        expect(primitive.listSemantics().sort(), name).toEqual(name.startsWith("logo-") ? ["NORMAL", "POSITION", "TEXCOORD_0"] : ["COLOR_0", "NORMAL", "POSITION"]);
        if (!name.startsWith("logo-")) expect(["matte", "gloss", "paint", "chrome", "glass", "room", "pane", "window", "cabin"], name).toContain(finish);
      }
    });
  }
  it("have every piece of the layout, once", () => {
    const names = files.flatMap(({ parts }) => [...new Set(parts.map((p) => p.name))]);
    expect(names.sort()).toEqual([...Object.keys(SIZES), ...files.flatMap(({ cars }) => cars.map((c) => `${c}-lite`))].sort());
  });
  it("has the size the colliders are made for", () => {
    for (const [name, { size }] of Object.entries(SIZES)) {
      const box = new Box3();
      for (const { node, primitive } of files.flatMap((f) => f.parts).filter((p) => p.name === name)) {
        const position = primitive.getAttribute("POSITION")!;
        const matrix = new Matrix4().fromArray(node.getWorldMatrix());
        for (let i = 0; i < position.getCount(); i += 1) box.expandByPoint(new Vector3().fromArray(position.getElement(i, [])).applyMatrix4(matrix));
      }
      box.getSize(new Vector3()).toArray().forEach((got, k) => expect(Math.abs(got - size[k]!), `${name} ${k}`).toBeLessThan(0.12));
    }
  });
});

describe("the originals of the dealerships", () => {
  it("are kept unchanged, each with a source and a licence that allows commercial use", () => {
    const kept = readdirSync(originals).filter((f) => /\.(glb|svg)$/.test(f)).sort();
    expect(kept).toEqual(sources.map((s) => s.file).sort());
    for (const s of sources) {
      expect(createHash("sha256").update(readFileSync(path.join(originals, s.file))).digest("hex"), s.file).toBe(s.sha256);
      // Logos: free of copyright, still trademarks.
      expect(s.file.endsWith(".svg") ? ["Public domain (trademark)"] : ["CC BY 3.0", "CC BY 4.0"], s.file).toContain(s.licence);
    }
  });
  it("are all credited", () => {
    expect(CREDITS.map((c) => c.source).sort()).toEqual(sources.map((s) => s.source).sort());
  });
});

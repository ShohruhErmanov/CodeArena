import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Mesh, Vector3 } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { describe, expect, it } from "vitest";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import SIZES from "../../src/features/world/openworld/decorSizes.json";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import CREDITS from "../../src/three/loaders/openWorldCredits.json";

const root = path.resolve(import.meta.dirname, "../..");
const asset = MODEL_ASSETS.openWorldDecor;
const file = readFileSync(path.join(root, "public", asset.path));
await MeshoptDecoder.ready;
const document = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder }).readBinary(file);
const meshes = document.getRoot().listNodes().filter((n) => n.getMesh());
const primitives = meshes.map((n) => ({ name: n.getName(), node: n, primitive: n.getMesh()!.listPrimitives()[0]! }));

const originals = path.join(root, "assets-src/third-party/open-world");
const sources = JSON.parse(readFileSync(path.join(originals, "sources.json"), "utf8")) as { file: string; title: string; author: string; source: string; licence: string; sha256: string }[];

describe("open-world-decor.glb", () => {
  it("stays within its budget", () => {
    expect(file.length).toBeLessThanOrEqual(asset.maxBytes);
    expect(primitives.reduce((sum, p) => sum + p.primitive.getIndices()!.getCount() / 3, 0)).toBeLessThanOrEqual(asset.maxTriangles);
  });
  it("has exactly the pieces the layout knows, painted or with a picture", () => {
    expect(primitives.map((p) => p.name).sort()).toEqual(Object.keys(SIZES).sort());
    for (const { name, primitive } of primitives) {
      expect([["COLOR_0", "NORMAL", "POSITION"], ["NORMAL", "POSITION", "TEXCOORD_0"]], name).toContainEqual(primitive.listSemantics().sort());
    }
  });
  it("stands on the ground at the size the colliders are made for", () => {
    for (const { name, node, primitive } of primitives) {
      const box = new Box3();
      const position = primitive.getAttribute("POSITION")!;
      const matrix = new Mesh().matrix.fromArray(node.getWorldMatrix());
      for (let i = 0; i < position.getCount(); i += 1) box.expandByPoint(new Vector3().fromArray(position.getElement(i, [])).applyMatrix4(matrix));
      const size = box.getSize(new Vector3()).toArray();
      SIZES[name as keyof typeof SIZES].forEach((want, k) => expect(Math.abs(size[k]! - want), `${name} ${k}`).toBeLessThan(Math.max(0.2, want * 0.12)));
      // The courts are let into the ground up to their playing surface.
      expect(Math.abs(box.min.y), name).toBeLessThan(name.endsWith("-court") ? 0.2 : 0.15);
    }
  });
});

describe("the originals", () => {
  it("are kept as downloaded, each with a source and a licence that allows commercial use", () => {
    expect(readdirSync(originals).filter((f) => f.endsWith(".glb")).sort()).toEqual(sources.map((s) => s.file).sort());
    for (const s of sources) {
      expect(createHash("sha256").update(readFileSync(path.join(originals, s.file))).digest("hex"), s.file).toBe(s.sha256);
      expect(["CC0 1.0", "CC BY 3.0"], s.file).toContain(s.licence);
      expect(s.author && s.title && s.source, s.file).toBeTruthy();
    }
  });
  it("credits every work that asks for it", () => {
    const credited = new Set(CREDITS.map((c) => c.source));
    for (const { source, licence } of sources) if (licence.startsWith("CC BY")) expect(credited, source).toContain(source);
  });
});

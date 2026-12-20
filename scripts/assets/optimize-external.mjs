#!/usr/bin/env node
/**
 * Optimises a normalised third-party GLB (from scripts/blender/import_external.py) for WebGL.
 *
 *   node scripts/assets/optimize-external.mjs <in.glb> <out.glb> [--texture-size=1024]
 *
 * dedup + prune + weld, textures resized to at most --texture-size and stored as WebP
 * (EXT_texture_webp, supported by three's GLTFLoader), then EXT_meshopt_compression.
 * Draco and KTX2 are not used (see docs/3d/ASSET_OPTIMIZATION_GUIDELINES.md). Never overwrites.
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import { isProtectedAsset } from "./protected-assets.mjs";

const args = process.argv.slice(2);
const [input, output] = args.filter((a) => !a.startsWith("--"));
const textureSize = Number(args.find((a) => a.startsWith("--texture-size="))?.split("=")[1] ?? 1024);
if (!input || !output) {
  console.error("usage: node scripts/assets/optimize-external.mjs <in.glb> <out.glb> [--texture-size=1024]");
  process.exit(2);
}
if (isProtectedAsset(output) || existsSync(output)) {
  console.error(`Refusing to overwrite an existing file: ${output}`);
  process.exit(2);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

function stats(document) {
  const root = document.getRoot();
  let triangles = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      triangles += (indices ? indices.getCount() : prim.getAttribute("POSITION").getCount()) / 3;
    }
  }
  const textures = root.listTextures().map((t) => {
    const size = t.getSize();
    return { mimeType: t.getMimeType(), width: size?.[0] ?? null, height: size?.[1] ?? null, bytes: t.getImage()?.byteLength ?? 0 };
  });
  const primitives = root.listMeshes().reduce((n, m) => n + m.listPrimitives().length, 0);
  return { triangles, materials: root.listMaterials().length, primitives, textures };
}

const document = await io.read(input);
const before = stats(document);
await document.transform(
  dedup(),
  prune(),
  weld(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [textureSize, textureSize], quality: 85 }),
  meshopt({ encoder: MeshoptEncoder, level: "medium" }),
);
mkdirSync(path.dirname(output), { recursive: true });
await io.write(output, document);
const after = stats(document);
const report = { input: path.basename(input), output, bytesBefore: statSync(input).size, bytesAfter: statSync(output).size, before, after };
console.log("CODEARENA_OPTIMIZE_REPORT " + JSON.stringify(report));

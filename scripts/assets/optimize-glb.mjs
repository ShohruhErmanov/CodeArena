#!/usr/bin/env node
/**
 * Optimises a staged Blender GLB for the app and reports what changed.
 *
 *   node scripts/assets/optimize-glb.mjs <staged.glb> <out.glb> [--no-meshopt] [--position-bits=14] [--drop-uv] [--drop-unused-uv] [--float-positions]
 *
 * dedup + prune + weld, then EXT_meshopt_compression (the app bundles its decoder; Draco and
 * KTX2 are not used, see docs/3d/ASSET_OPTIMIZATION_GUIDELINES.md). Node names, material names,
 * skins and animations are kept. The output must be a new file: nothing is overwritten.
 */
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, EXTTextureWebP, KHRMaterialsEmissiveStrength, KHRMeshQuantization } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, quantize, reorder, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { isProtectedAsset } from "./protected-assets.mjs";

const [input, output] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
if (!input || !output) {
  console.error("usage: node scripts/assets/optimize-glb.mjs <staged.glb> <out.glb> [--no-meshopt] [--position-bits=14] [--drop-uv] [--drop-unused-uv] [--float-positions]");
  process.exit(2);
}
if (isProtectedAsset(output) || existsSync(output)) {
  console.error(`Refusing to overwrite an existing file: ${output}`);
  process.exit(1);
}

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization, KHRMaterialsEmissiveStrength])
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

function describe(document, file) {
  const root = document.getRoot();
  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  return {
    bytes: statSync(file).size,
    triangles: primitives.reduce((sum, p) => sum + (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3, 0),
    vertices: primitives.reduce((sum, p) => sum + p.getAttribute("POSITION").getCount(), 0),
    primitives: primitives.length,
    nodes: root.listNodes().length,
    materials: root.listMaterials().map((m) => m.getName()).sort(),
    animations: root.listAnimations().map((a) => a.getName()).sort(),
  };
}

const document = await io.read(input);
const before = describe(document, input);
if (process.argv.includes("--drop-uv")) {
  // For models without textures: UV seams split vertices, so without them weld() can join more.
  for (const primitive of document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives())) {
    for (const semantic of primitive.listSemantics()) if (semantic.startsWith("TEXCOORD_")) primitive.setAttribute(semantic, null);
  }
}
if (process.argv.includes("--drop-unused-uv")) {
  // Library materials without texture maps never read their UVs.
  const { materials } = JSON.parse(readFileSync(new URL("../../src/three/materials/library.json", import.meta.url), "utf8"));
  for (const primitive of document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives())) {
    const material = materials[primitive.getMaterial()?.getName()];
    if (material && (!material.surface || material.metalness > 0.5)) primitive.setAttribute("TEXCOORD_0", null);
  }
}
await document.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true }), weld());
if (process.argv.includes("--float-positions")) {
  // Skinned meshes that share one skeleton: quantised positions would give each mesh a bind pose of its own.
  await document.transform(
    reorder({ encoder: MeshoptEncoder, level: "medium" }),
    quantize({ pattern: /^(NORMAL|COLOR|JOINTS|WEIGHTS)(_\d+)?$/, quantizeNormal: 8, quantizeColor: 16, quantizeWeight: 8 }),
  );
  document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
} else if (!process.argv.includes("--no-meshopt")) {
  // 14-bit positions stay below 5 mm error across an 80 m district; the 300 m street network needs --position-bits=16.
  const bits = Number(process.argv.find((arg) => arg.startsWith("--position-bits="))?.split("=")[1] ?? 14);
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: "medium", quantizePosition: bits, quantizeTexcoord: 16 }));
}

mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
await io.write(output, document);
const after = describe(await io.read(output), output);
for (const key of ["materials", "animations"]) {
  if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
    console.error(`${key} changed: ${before[key]} -> ${after[key]}`);
    process.exitCode = 1;
  }
}
console.log(JSON.stringify({ input, output, before, after }, null, 2));

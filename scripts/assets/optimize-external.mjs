#!/usr/bin/env node
/**
 * Optimises a normalised third-party GLB (from scripts/blender/import_external.py) for WebGL.
 *
 *   node scripts/assets/optimize-external.mjs <in.glb> <out.glb> [--texture-size=1024] [--lite-ratio=0.34] [--thin=Idle:3]
 *
 * dedup + prune + weld, textures resized to at most --texture-size and stored as WebP
 * (EXT_texture_webp, supported by three's GLTFLoader), then EXT_meshopt_compression.
 * --lite-ratio also writes <out>-lite.glb for the Low and Medium tiers: the same file simplified with
 * meshoptimizer to that share of its triangles (UVs and normals kept), textures at half the size (min 512).
 * --thin=<clip>:<n> keeps every n-th key of a slow clip that was exported at a frame rate only fast ones need.
 * Draco and KTX2 are not used (see docs/3d/ASSET_OPTIMIZATION_GUIDELINES.md). Never overwrites.
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, simplify, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import { isProtectedAsset } from "./protected-assets.mjs";

const args = process.argv.slice(2);
const [input, output] = args.filter((a) => !a.startsWith("--"));
const textureSize = Number(args.find((a) => a.startsWith("--texture-size="))?.split("=")[1] ?? 1024);
const liteArg = args.find((a) => a.startsWith("--lite-ratio="))?.split("=")[1];
const liteRatio = liteArg === undefined ? null : Number(liteArg);
if (liteRatio !== null && !(liteRatio >= 0.05 && liteRatio <= 0.9)) {
  console.error("--lite-ratio must be between 0.05 and 0.9");
  process.exit(2);
}
const [thinClip, thinStep] = (args.find((a) => a.startsWith("--thin="))?.split("=")[1] ?? ":1").split(":");
if (!input || !output) {
  console.error("usage: node scripts/assets/optimize-external.mjs <in.glb> <out.glb> [--texture-size=1024]");
  process.exit(2);
}
const liteOutput = liteRatio === null ? null : output.replace(/\.glb$/i, "-lite.glb");
if (isProtectedAsset(output) || existsSync(output) || (liteOutput && (liteOutput === output || existsSync(liteOutput)))) {
  console.error(`Refusing to overwrite an existing file: ${output}`);
  process.exit(2);
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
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

/** Keeps every n-th key, and the last, of all tracks of one clip. */
function thin(document) {
  const step = Number(thinStep);
  if (step < 2) return;
  const clip = document.getRoot().listAnimations().find((a) => a.getName() === thinClip);
  if (!clip) throw new Error(`--thin: no clip named ${thinClip}`);
  for (const sampler of clip.listSamplers()) {
    const [times, values] = [sampler.getInput(), sampler.getOutput()];
    const count = times.getCount();
    if (count <= 2 * step) continue;
    const kept = Array.from({ length: count }, (_, i) => i).filter((i) => i % step === 0 || i === count - 1);
    const pick = (accessor) => {
      const copy = accessor.clone();
      const size = accessor.getElementSize();
      const array = accessor.getArray();
      return copy.setArray(array.constructor.from(kept.flatMap((i) => Array.from(array.subarray(i * size, (i + 1) * size)))));
    };
    sampler.setInput(pick(times)).setOutput(pick(values));
  }
}

async function build(file, { ratio, size }) {
  const document = await io.read(input);
  const before = stats(document);
  thin(document);
  await document.transform(
    dedup(),
    prune(),
    weld(),
    ...(ratio === null ? [] : [simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.01 })]),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [size, size], quality: 85 }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" }),
  );
  mkdirSync(path.dirname(file), { recursive: true });
  await io.write(file, document);
  return { before, after: stats(document), bytes: statSync(file).size };
}

const main = await build(output, { ratio: null, size: textureSize });
const lite = liteOutput ? await build(liteOutput, { ratio: liteRatio, size: Math.max(512, textureSize / 2) }) : null;
const report = {
  input: path.basename(input), output, bytesBefore: statSync(input).size, bytesAfter: main.bytes, before: main.before, after: main.after,
  lite: lite && { output: liteOutput, ratio: liteRatio, bytes: lite.bytes, after: lite.after },
};
console.log("CODEARENA_OPTIMIZE_REPORT " + JSON.stringify(report));

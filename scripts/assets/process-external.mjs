#!/usr/bin/env node
/**
 * Turns a downloaded third-party model into a runtime asset and records the result.
 *
 *   node scripts/assets/process-external.mjs <asset-id> [--height=<m>] [--max-faces=<n>] [--texture-size=1024] [--yaw=<deg>] [--lite-ratio=<0.05-0.9>] [--rig]
 *
 * 1. scripts/blender/import_external.py: clean up, apply transforms, join, scale, origin, optional decimation
 *    (with --rig: scripts/blender/prepare_vehicle.py and the original's rig.json: separate wheels, door, steering wheel)
 *    (never below 35% of the triangles) -> .cache/codearena-mcp/jobs/<job>/normalized.glb
 * 2. scripts/assets/optimize-external.mjs: textures to WebP at most --texture-size, meshopt
 *    -> public/assets/3d/external/<category>/<id>.glb
 * 3. The entry in src/three/loaders/external-assets.json gets its path, numbers and status "optimized".
 * The original in assets-src/external/ is only read. An existing output is never overwritten.
 */
import path from "node:path";
import { processAsset } from "../../sketchfab-mcp/dist/pipeline.js";
import { exclusive, projectRoot, audit } from "../../sketchfab-mcp/dist/workspace.js";

const root = await projectRoot(path.resolve(import.meta.dirname, "../.."));
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const option = (name) => {
  const value = args.find((a) => a.startsWith("--" + name + "="));
  return value === undefined ? undefined : Number(value.split("=")[1]);
};
const job = { root, signal: AbortSignal.timeout(300000), progress: async (message) => console.error(message) };
try {
  await audit(root, "asset:external", "start");
  const result = await exclusive(root, "asset:external", () => processAsset(job, {
    id, heightMeters: option("height"), maxTriangles: option("max-faces"), textureSize: option("texture-size"), yawDegrees: option("yaw"), liteRatio: option("lite-ratio"), rig: args.includes("--rig") || undefined,
  }));
  await audit(root, "asset:external", "ok");
  console.log(JSON.stringify(result, null, 2));
} catch (e) {
  await audit(root, "asset:external", "failed");
  console.error(e?.name === "Problem" ? e.message : "Processing failed. Check the arguments and original.");
  process.exitCode = 1;
}

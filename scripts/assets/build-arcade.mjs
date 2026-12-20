/** Stage one editable asset, Cycles preview and Meshopt delivery file per job. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const jobs = new Set([
  "developer-tower", "setting-central-plaza", "innovation-hub", "cloud-data-center", "open-source-lab", "setting-tech",
  "learning-academy", "setting-learning", "coding-arena", "setting-competition", "company-hq", "setting-company",
  "developer-marketplace", "setting-marketplace", "building-kit", "street-props",
]);
const names = process.argv.slice(2);
if (!names.length || names.some((name) => !jobs.has(name)) || new Set(names).size !== names.length) {
  console.error("Choose distinct model names from", [...jobs].join(", "));
  process.exit(2);
}
const staging = path.join(root, ".cache", "assets");
mkdirSync(staging, { recursive: true });
const folder = mkdtempSync(path.join(staging, "arcade-"));
console.log("Review folder", folder);

function run(...args) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit", timeout: 300_000 });
  if (result.error || result.status !== 0) throw result.error ?? new Error("Asset step failed");
}

for (const name of names) {
  const stem = path.join(folder, "arc-" + name);
  const packed = path.join(folder, "packed", "arc-" + name + ".glb");
  run("scripts/blender/run-blender.mjs", "scripts/blender/arcade.py", stem + ".glb", stem + ".blend", name);
  if (!existsSync(stem + ".png") || !existsSync(stem + ".blend")) throw new Error("Incomplete Blender output");
  run("scripts/assets/optimize-glb.mjs", stem + ".glb", packed);
  const bytes = readFileSync(packed);
  const gltf = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
  if (!gltf.extensionsUsed?.includes("EXT_meshopt_compression") || gltf.images?.length || gltf.animations?.length) {
    throw new Error("Unexpected runtime payload for " + name);
  }
}

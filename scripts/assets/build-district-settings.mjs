/**
 * Build the six district settings with headless Blender: node scripts/assets/build-district-settings.mjs [district…]
 * Writes raw GLBs to .cache/assets/ and sources to assets-src/blender/. Publish one with
 * `npm run asset:optimize -- .cache/assets/setting-<id>.glb public/assets/3d/districts/setting-<id>.glb`
 * after deleting the previous output: the optimiser never overwrites.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const IDS = ["central-plaza", "tech", "learning", "competition", "company", "marketplace"];
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !IDS.includes(id));
if (unknown.length > 0) {
  console.error(`Unknown district: ${unknown.join(", ")}. Use ${IDS.join(", ")}.`);
  process.exit(1);
}
const root = path.resolve(import.meta.dirname, "../..");
for (const id of wanted.length > 0 ? wanted : IDS) {
  const { status } = spawnSync(
    process.execPath,
    ["scripts/blender/run-blender.mjs", "scripts/blender/district_settings.py", `.cache/assets/setting-${id}.glb`, `assets-src/blender/setting-${id}.blend`, id],
    { cwd: root, stdio: "inherit" },
  );
  if (status !== 0) process.exit(status ?? 1);
}

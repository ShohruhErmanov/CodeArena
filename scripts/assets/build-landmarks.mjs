/**
 * Build the eight enterable buildings with headless Blender: node scripts/assets/build-landmarks.mjs [building-id… | far]
 * Writes raw GLBs to .cache/assets/ and sources to assets-src/blender/. "far" is the one model with all eight in simple form:
 * rebuild it whenever a building changes. Publish a file with
 * `npm run asset:optimize -- .cache/assets/<file>.glb public/assets/3d/buildings/<file>.glb`
 * after deleting the previous output: the optimiser never overwrites.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

/** developer-tower.glb is the protected original, so the new tower has its own file name. */
const FILES = {
  "developer-tower": "developer-tower-v2",
  "innovation-hub": "innovation-hub",
  "cloud-data-center": "cloud-data-center",
  "open-source-lab": "open-source-lab",
  "learning-academy": "learning-academy",
  "coding-arena": "coding-arena",
  "company-hq": "company-hq",
  "developer-marketplace": "developer-marketplace",
  far: "landmarks-far",
};
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !Object.hasOwn(FILES, id));
if (unknown.length > 0) {
  console.error(`Unknown building: ${unknown.join(", ")}. Use ${Object.keys(FILES).join(", ")}.`);
  process.exit(1);
}
const root = path.resolve(import.meta.dirname, "../..");
for (const id of wanted.length > 0 ? wanted : Object.keys(FILES)) {
  const { status } = spawnSync(
    process.execPath,
    ["scripts/blender/run-blender.mjs", "scripts/blender/landmark_buildings.py", `.cache/assets/${FILES[id]}.glb`, `assets-src/blender/${FILES[id]}.blend`, id],
    { cwd: root, stdio: "inherit" },
  );
  if (status !== 0) process.exit(status ?? 1);
}

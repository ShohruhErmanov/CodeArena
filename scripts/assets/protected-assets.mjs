import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "../..");

/** The first production models and sources stay untouched until each replacement is validated and backed up. */
export const PROTECTED_ASSETS = [
  "public/assets/3d/buildings/developer-tower.glb",
  "public/assets/3d/characters/developer-avatar.glb",
  "public/assets/3d/districts/tech-district.glb",
  "assets-src/blender/developer-tower.blend",
  "assets-src/blender/developer-avatar.blend",
  "assets-src/blender/tech-district.blend",
];

const protectedPaths = new Set(PROTECTED_ASSETS.map((file) => path.join(REPO, file).toLowerCase()));

/** Case-insensitive because the project is developed on Windows. */
export function isProtectedAsset(file, cwd = process.cwd()) {
  return protectedPaths.has(path.resolve(cwd, file).toLowerCase());
}

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from "three";
import { atmosphere } from "../../src/three/lighting/atmosphere";
import { palette } from "../../src/three/materials/palette";
import {
  createLibraryMaterial,
  isLibraryMaterial,
  LIBRARY_MATERIAL_NAMES,
  MaterialLibrary,
  SURFACE_NAMES,
  surfaceMapPaths,
  type SurfaceSet,
} from "../../src/three/materials/materialLibrary";
import { isProtectedAsset, PROTECTED_ASSETS } from "../../scripts/assets/protected-assets.mjs";

const publicFile = (file: string) => new URL(`../../public/${file}`, import.meta.url);
const fakeSurfaces = () =>
  Object.fromEntries(SURFACE_NAMES.map((name) => [name, { color: new Texture(), normal: new Texture(), orm: new Texture() }])) as SurfaceSet;

describe("surface maps", () => {
  it("ships every map the library can request, within budget", () => {
    const full = SURFACE_NAMES.flatMap((surface) => surfaceMapPaths(surface, "full"));
    expect(full).toHaveLength(SURFACE_NAMES.length * 3);
    for (const file of full) expect(existsSync(publicFile(file)), file).toBe(true);
    const bytes = (files: string[]) => files.reduce((sum, file) => sum + statSync(publicFile(file)).size, 0);
    expect(bytes(full)).toBeLessThanOrEqual(1_200_000);
    expect(bytes(SURFACE_NAMES.flatMap((surface) => surfaceMapPaths(surface, "color")))).toBeLessThanOrEqual(400_000);
  });
});

describe("material library", () => {
  it("builds valid PBR values and keeps the brand accents in step with the palette", () => {
    for (const name of LIBRARY_MATERIAL_NAMES) {
      const material = createLibraryMaterial(name, null);
      expect(material.name).toBe(name);
      expect(material.roughness).toBeGreaterThan(0);
      expect(material.roughness).toBeLessThanOrEqual(1);
      expect(material.metalness).toBeLessThanOrEqual(1);
      expect(material.map).toBeNull();
    }
    const hex = (name: "CA_AccentBlue" | "CA_AccentViolet" | "CA_Signage") => `#${createLibraryMaterial(name, null).color.getHexString()}`;
    expect(hex("CA_AccentBlue")).toBe(palette.electricBlue);
    expect(hex("CA_AccentViolet")).toBe(palette.violet);
    expect(hex("CA_Signage")).toBe(palette.moonlight);
  });

  it("shares one textured material per name and leaves unknown and original materials alone", () => {
    const library = new MaterialLibrary(fakeSurfaces());
    const original = new MeshStandardMaterial({ name: "CA_Stone" });
    const custom = new MeshStandardMaterial({ name: "Custom" });
    const meshes = [new Mesh(new BoxGeometry(), original), new Mesh(new BoxGeometry(), original), new Mesh(new BoxGeometry(), custom)];
    expect(library.applyTo(new Group().add(...meshes))).toEqual(["Custom"]);
    expect(meshes[0]?.material).toBe(library.get("CA_Stone"));
    expect(meshes[1]?.material).toBe(meshes[0]?.material);
    expect(library.get("CA_Stone").normalMap).not.toBeNull();
    expect(meshes[2]?.material).toBe(custom);
    expect(isLibraryMaterial("toString")).toBe(false);
  });

  it("releases its materials and maps", () => {
    const surfaces = fakeSurfaces();
    const library = new MaterialLibrary(surfaces);
    const disposed = vi.fn();
    library.get("CA_Wood").addEventListener("dispose", disposed);
    surfaces.wood.color?.addEventListener("dispose", disposed);
    library.dispose();
    expect(disposed).toHaveBeenCalledTimes(2);
  });
});

describe("atmosphere and export guards", () => {
  it("has ascending sky stops and a fog that ends before the camera far plane", () => {
    const heights = atmosphere.sky.map((stop) => stop.at);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(atmosphere.fog.near).toBeLessThan(atmosphere.fog.far);
    expect(atmosphere.fog.far).toBeLessThan(900);
  });

  it("protects the original models and sources on any path spelling", () => {
    const repo = new URL("../..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
    for (const file of PROTECTED_ASSETS) {
      expect(isProtectedAsset(file, repo)).toBe(true);
      expect(isProtectedAsset(file.toUpperCase(), repo)).toBe(true);
    }
    expect(isProtectedAsset("public/assets/3d/districts/learning-district.glb", repo)).toBe(false);
  });

  it("refuses to run Blender onto an original, and no npm command asks for it", () => {
    const repo = path.resolve(import.meta.dirname, "../..");
    for (const args of [[PROTECTED_ASSETS[0]!], [".cache/assets/none.glb", PROTECTED_ASSETS[3]!]]) {
      // The script name does not exist, so nothing could be written even without the check.
      const run = spawnSync(process.execPath, ["scripts/blender/run-blender.mjs", "no-such-script.py", ...args], { cwd: repo, encoding: "utf8" });
      expect(run.status).toBe(2);
      expect(run.stderr).toContain("protected original");
    }
    const { scripts } = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8")) as { scripts: Record<string, string> };
    const outputs = Object.entries(scripts).filter(([name]) => name.startsWith("asset")).flatMap(([, command]) => command.split(" "));
    expect(outputs.filter((word) => /\.(glb|blend)$/.test(word) && isProtectedAsset(word, repo))).toEqual([]);
  });
});

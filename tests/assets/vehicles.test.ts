import { readFileSync } from "node:fs";
import path from "node:path";
import { Mesh, type Material } from "three";
import { describe, expect, it } from "vitest";
import { FarCar } from "../../src/features/vehicles/farCar";
import { farVersion, loadSimplifier } from "../../src/three/geometry/farVersion";
import { parseGlb } from "./glb";
import registry from "../../src/three/loaders/external-assets.json";

/**
 * The drivable cars' GLBs (full and lite) must carry every node the vehicle system animates, under the names
 * the registry's rig gives, and stay within a size a phone can load. Reads the GLB JSON chunk directly
 * (WebP textures cannot be decoded in Node).
 */
interface Gltf {
  nodes: Array<{ name?: string; mesh?: number }>;
  meshes: Array<{ primitives: Array<{ indices?: number; attributes: Record<string, number> }> }>;
  accessors: Array<{ count: number }>;
  extensionsRequired?: string[];
}

function readGlb(publicPath: string): { bytes: number; json: Gltf } {
  const file = readFileSync(path.resolve(import.meta.dirname, "../../public", publicPath));
  expect(file.toString("ascii", 0, 4)).toBe("glTF");
  const length = file.readUInt32LE(12);
  return { bytes: file.length, json: JSON.parse(file.toString("utf8", 20, 20 + length)) as Gltf };
}

function triangles(json: Gltf): number {
  return json.meshes.reduce((sum, m) => sum + m.primitives.reduce((n, p) => n + json.accessors[p.indices ?? p.attributes.POSITION!]!.count / 3, 0), 0);
}

const cars = registry.assets.filter((a) => "rig" in a && a.rig);

describe("drivable car models", () => {
  it("exist for all eleven cars", () => {
    expect(cars.map((c) => c.id).sort()).toEqual([
      "2019-chevrolet-malibu-premier-507a77",
      "2022-chevrolet-tracker-rs-335t-43e737",
      "2023-chevrolet-monza-dfda86",
      "2024-chevrolet-captiva-premier-xl-e951a6",
      "2025-chevrolet-traverse-lt-da39e6",
      "chevrolet-cobalt-ltz-2014-f91cbe",
      "chevrolet-damas-70f855",
      "chevrolet-equinox-rs-5ce094",
      "chevrolet-onix-bfd798",
      "chevrolet-tahoe-1dd788",
      "midnight-black-chevrolet-gentra-in-a-sho-c2ada6",
    ]);
  });

  for (const car of cars) {
    const rig = (car as unknown as { rig: { parts: Record<string, { node: string }> } }).rig;
    const lite = (car as unknown as { lite: { path: string; triangles: number } }).lite;

    it(`${car.name}: full and lite files carry the body and every rigged part`, () => {
      const expected = ["Body", ...Object.values(rig.parts).map((p) => p.node)].sort();
      for (const file of [car.path!, lite.path]) {
        const { json } = readGlb(file);
        const named = json.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name).sort();
        expect(named, file).toEqual(expected);
        expect(json.extensionsRequired ?? []).toContain("EXT_meshopt_compression");
      }
      expect(Object.keys(rig.parts)).toEqual(expect.arrayContaining(["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr", "door"]));
    });

    it(`${car.name}: sizes and triangle counts match the registry and stay light`, () => {
      const full = readGlb(car.path!);
      expect(full.bytes).toBe(car.optimized!.bytes);
      expect(triangles(full.json)).toBe(car.optimized!.triangles);
      expect(full.bytes).toBeLessThan(2.6 * 1024 * 1024);
      expect(car.optimized!.triangles).toBeLessThan(130_000);
      const small = readGlb(lite.path);
      expect(triangles(small.json)).toBe(lite.triangles);
      expect(small.bytes).toBeLessThan(1024 * 1024);
      expect(lite.triangles).toBeLessThan(car.optimized!.triangles / 2);
    });
  }
});

describe("far cars (Low)", () => {
  for (const car of cars) {
    const lite = (car as unknown as { lite: { path: string; triangles: number } }).lite;

    it(`${car.name}: one mesh per material, at most a third of the lite triangles`, async () => {
      const simplifier = await loadSimplifier();
      expect(simplifier).not.toBeNull();
      const { scene } = await parseGlb(path.resolve(import.meta.dirname, "../../public", lite.path));
      const materials = new Set<string>();
      scene.traverse((o) => void (o instanceof Mesh && materials.add((o.material as Material).uuid)));
      const far = await FarCar.make(scene, async (geometry, options) => farVersion(geometry, simplifier!, options));
      expect(far.group.children.length).toBeLessThanOrEqual(materials.size);
      expect(far.triangles()).toBeLessThan(lite.triangles / 3);
      if (process.env.LOD_REPORT) console.log(car.name, { lite: lite.triangles, far: far.triangles(), meshes: far.group.children.length, materials: materials.size });
      far.dispose();
    });
  }
});

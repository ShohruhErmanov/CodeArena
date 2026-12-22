import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Group, Mesh, Raycaster, Vector3, type Material, type MeshStandardMaterial, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DISTRICT_PAVING_HEIGHT, footprintsOf, onDistrictPaving, settingItems, SETTING_IDS } from "../../src/features/world/config/districtSettings";
import { pavingHeightAt } from "../../src/features/world/config/streets";
import { MODEL_ASSETS, type SettingAssetId } from "../../src/three/loaders/assetRegistry";
import { isLibraryMaterial, MaterialLibrary } from "../../src/three/materials/materialLibrary";
import { mergeModel } from "../../src/three/materials/mergedSurface";

const ASSETS: Record<string, SettingAssetId> = {
  "central-plaza": "settingPlaza", tech: "settingTech", learning: "settingLearning",
  competition: "settingCompetition", company: "settingCompany", marketplace: "settingMarketplace",
};
/** Items whose solid is not a filled block: posts with room between them, or one shape for a group of small ones. */
const OPEN = new Set(["cafe-set", "amphitheatre", "wayfinder", "meeting-pod"]);

async function load(id: SettingAssetId): Promise<Object3D> {
  const buffer = readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS[id].path));
  const bytes = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  const { scene } = await new Promise<{ scene: Object3D }>((resolve, reject) =>
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes, "", resolve, reject),
  );
  scene.updateMatrixWorld(true);
  return scene;
}

describe.each(SETTING_IDS)("%s setting", (id) => {
  let scene: Object3D;
  beforeAll(async () => {
    scene = await load(ASSETS[id]!);
  });

  it("uses library materials only", () => {
    scene.traverse((o) => {
      if (o instanceof Mesh) expect(isLibraryMaterial((o.material as Material).name), (o.material as Material).name).toBe(true);
    });
  });

  it("draws its paving where the app says it is", () => {
    const ground = scene.getObjectByName("Ground");
    if (!ground) {
      expect(id).toBe("central-plaza");
      return;
    }
    const box = new Box3().setFromObject(ground, true);
    let paved = 0;
    for (let x = box.min.x - 3.1; x < box.max.x + 3; x += 1.7) {
      for (let z = box.min.z - 3.1; z < box.max.z + 3; z += 1.7) {
        const hit = new Raycaster(new Vector3(x, 1, z), new Vector3(0, -1, 0)).intersectObject(ground, true)[0];
        if (hit && onDistrictPaving(x, z)) {
          expect(Math.abs(hit.point.y - DISTRICT_PAVING_HEIGHT)).toBeLessThan(0.02);
          paved += 1;
        } else if ([[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]].every(([dx, dz]) => onDistrictPaving(x + dx!, z + dz!))) {
          // Paving of another district, or of the streets, may meet this one.
          expect(x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z, `no paving at ${x}, ${z}`).toBe(true);
        }
      }
    }
    expect(paved).toBeGreaterThan(40);
  });

  it("models every solid item where its collider is", () => {
    const setting = scene.getObjectByName("Setting")!;
    for (const item of settingItems(id)) {
      if (OPEN.has(item.type)) continue;
      for (const f of footprintsOf(item)) {
        const base = id === "central-plaza" ? 0.3 : pavingHeightAt(f.x, f.z);
        // Two points, because a footprint may have a gap in its middle (the pair of data racks).
        const tops = (f.kind === "box" ? [0, f.halfWidth / 2] : [0]).map((u) => {
          const [x, z] = f.kind === "box" ? [f.x + Math.cos(f.yaw) * u, f.z - Math.sin(f.yaw) * u] : [f.x, f.z];
          return new Raycaster(new Vector3(x, base + f.height + 0.6, z), new Vector3(0, -1, 0)).intersectObject(setting, true)[0]?.point.y ?? 0;
        });
        expect(Math.max(...tops) - base, `${item.type} at ${f.x.toFixed(1)}, ${f.z.toFixed(1)}`).toBeGreaterThan(0.3);
      }
    }
  });

  it("draws in at most seven calls and gives its memory back", () => {
    const library = new MaterialLibrary(null);
    const model = mergeModel(scene, library, { castShadow: true, plainFoliage: true });
    expect(model.meshes.length).toBeLessThanOrEqual(7);
    const parent = new Group().add(...model.meshes);
    const disposed = vi.fn();
    for (const mesh of model.meshes) mesh.geometry.addEventListener("dispose", disposed);
    const count = model.meshes.length;
    model.dispose();
    expect(disposed).toHaveBeenCalledTimes(count);
    expect(parent.children).toHaveLength(0);
    library.dispose();
  });
});

describe("Meridian pedestrian clearance", () => {
  it.each([
    ["settingPlaza", 0, 10.5, 22.5, 1.55],
    ["settingLearning", -58, -47, -43, 1.3],
    ["settingTech", 74, -57, -50, 2],
    ["settingMarketplace", 0, 74, 77.8, 1.6],
  ] as const)("keeps the approach clear under %s", async (asset, x, start, end, halfWidth) => {
    const scene = await load(asset);
    scene.updateMatrixWorld(true);
    const setting = scene.getObjectByName("Setting")!;
    for (const height of [0.52, 1.3, 2.15]) {
      for (let dx = -halfWidth; dx <= halfWidth; dx += 0.25) {
        const ray = new Raycaster(new Vector3(x + dx, height, start), new Vector3(0, 0, 1), 0, end - start);
        expect(ray.intersectObject(setting, true)).toHaveLength(0);
      }
    }
  });
});

describe("building signs in the Tech District", () => {
  it("keep their letters clear of the screen behind them", async () => {
    const scene = await load("settingTech");
    for (const sign of settingItems("tech").filter((item) => item.type === "totem")) {
      const direction = new Vector3(-Math.sin(sign.yaw), 0, -Math.cos(sign.yaw));
      const side = new Vector3(Math.cos(sign.yaw), 0, -Math.sin(sign.yaw));
      const gaps: number[] = [];
      for (let u = -0.4; u <= 0.4; u += 0.01) {
        for (const y of [2.54, 2.57, 2.6, 2.63]) {
          const origin = new Vector3(sign.x, y, sign.z).addScaledVector(side, u).addScaledVector(direction, -1);
          const hits = new Raycaster(origin, direction).intersectObject(scene, true);
          const at = (name: string) => hits.find((h) => ((h.object as Mesh).material as Material).name === name)?.distance;
          const [letter, screen] = [at("CA_Signage"), at("CA_Screen")];
          if (letter !== undefined && screen !== undefined && letter < 1) gaps.push(screen - letter);
        }
      }
      expect(gaps.length).toBeGreaterThan(3);
      expect(Math.min(...gaps)).toBeGreaterThan(0.005);
    }
  });
});

describe("merged surfaces", () => {
  it("keeps each material's colour, finish and glow on its own vertices", async () => {
    const library = new MaterialLibrary(null);
    const scene = await load("settingTech");
    const { meshes } = mergeModel(scene, library, { castShadow: false, plainFoliage: true });
    const plain = meshes.find((m) => m.name === "merged-plain")!;
    const surface = plain.geometry.getAttribute("surfaceValues");
    const color = plain.geometry.getAttribute("color");
    const seen = new Set<string>();
    for (let i = 0; i < surface.count; i += 1) seen.add([color.getX(i), surface.getX(i), surface.getZ(i)].map((v) => v.toFixed(3)).join());
    for (const name of ["CA_AccentBlue", "CA_Paint", "CA_Metal"] as const) {
      const v = library.valuesOf(name);
      expect(seen.has([v.color.r, v.roughness, v.emissive].map((n) => n.toFixed(3)).join()), name).toBe(true);
    }
    expect((plain.material as MeshStandardMaterial).vertexColors).toBe(true);
  });
});

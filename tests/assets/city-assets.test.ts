import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, Mesh, Raycaster, Vector3, type BatchedMesh, type Material, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { beforeAll, describe, expect, it } from "vitest";
import { AVENUE, CANOPY_POSTS, pavingHeightAt, POOL_RIM, POOLS, RING, SIGNS, STREET_HEIGHTS, STREET_ROADS } from "../../src/features/world/config/streets";
import { buildKitBatches, readKitPieces } from "../../src/three/kit/kitBatches";
import { MODEL_ASSETS, type AssetId } from "../../src/three/loaders/assetRegistry";
import { isLibraryMaterial, MaterialLibrary } from "../../src/three/materials/materialLibrary";

const STYLES = ["A", "B", "C", "D"];
const PROPS = [
  "Street_Tree", "Plaza_Tree", "Tree_Lite", "Plaza_Tree_Lite", "Bush", "Grass", "Street_Light", "Plaza_Lamp", "Traffic_Light", "Bench", "Bin", "Planter", "Bollard",
];

function load(id: AssetId): Promise<GLTF> {
  const buffer = readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS[id].path));
  const bytes = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes, "", resolve, reject));
}

function materialNames(root: Object3D): string[] {
  const names = new Set<string>();
  root.traverse((o) => {
    if (o instanceof Mesh) names.add((o.material as Material).name);
  });
  return [...names];
}

function boundsOf(scene: Object3D, name: string): Box3 {
  const node = scene.getObjectByName(name);
  if (!node) throw new Error(`missing ${name}`);
  return new Box3().setFromObject(node, true);
}

describe("city-streets.glb", () => {
  let scene: Object3D;
  beforeAll(async () => {
    scene = (await load("cityStreets")).scene;
    scene.updateMatrixWorld(true);
  });

  it("keeps the distant skyline outside the playable square and separate from street quantization", () => {
    const coast = scene.getObjectByName("Waterfront")!;
    const point = new Vector3();
    let minRadius = Infinity;
    coast.traverse((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      const positions = mesh.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; ++i) {
        point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        minRadius = Math.min(minRadius, Math.max(Math.abs(point.x), Math.abs(point.z)));
      }
    });
    expect(Number.isFinite(minRadius)).toBe(true);
    expect(minRadius).toBeGreaterThan(150);
  });

  const groundAt = (x: number, z: number) => {
    const hit = new Raycaster(new Vector3(x, 0.5, z), new Vector3(0, -1, 0)).intersectObject(scene.getObjectByName("City_Ground")!, true)[0];
    return hit ? hit.point.y : 0;
  };

  it("uses library materials only", () => {
    expect(materialNames(scene).filter((n) => !isLibraryMaterial(n))).toEqual([]);
  });

  it("draws the paving where the app thinks it is", () => {
    let checked = 0;
    for (let x = -146; x <= 146; x += 7.3) {
      for (let z = -146; z <= 146; z += 7.3) {
        const radius = Math.hypot(x, z);
        if (radius < RING.deck + 1) continue;
        // Markings, kerbs and the Tech walkways lie a few centimetres above the surface around them.
        expect(Math.abs(groundAt(x, z) - pavingHeightAt(x, z)), `${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.065);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(1500);
    expect(groundAt(19, 3)).toBeCloseTo(STREET_HEIGHTS.deck, 1);
  });

  it("separates road, pavement and deck clearly at the edges", () => {
    for (const [x, z] of [[AVENUE.road - 1, 45], [AVENUE.road + 2, 45], [-60, AVENUE.road + 2], [RING.apron + 2.2, 3]] as const) {
      expect(groundAt(x, z)).toBeCloseTo(pavingHeightAt(x, z), 1);
    }
    for (const road of STREET_ROADS) {
      const [x, z] = [(road.minX + road.maxX) / 2 + 0.9, (road.minZ + road.maxZ) / 2 + 0.9];
      expect(groundAt(x, z), road.id).toBeLessThan(0.06);
    }
  });

  it("keeps the light lines above the stone they cross", () => {
    for (const [x, z, material] of [[0.7, 23.235, "CA_AccentBlue"], [0.7, -23.235, "CA_AccentBlue"], [3.29, 21.7, "CA_AccentWarm"], [-3.29, 15.3, "CA_AccentWarm"]] as const) {
      const [line, below] = new Raycaster(new Vector3(x, 2, z), new Vector3(0, -1, 0)).intersectObject(scene.getObjectByName("City_Ground")!, true);
      expect(((line!.object as Mesh).material as Material).name, `${x}, ${z}`).toBe(material);
      expect(line!.point.y - below!.point.y, `${x}, ${z}`).toBeGreaterThan(0.003);
    }
  });

  it("models the pools, canopy posts and signs where the colliders are", () => {
    const details = scene.getObjectByName("City_Details")!;
    const topAt = (x: number, z: number) =>
      new Raycaster(new Vector3(x, 4.2, z), new Vector3(0, -1, 0)).intersectObject(details, true)[0]?.point.y ?? 0;
    for (const pool of POOLS) expect(topAt(pool.minX + 0.15, (pool.minZ + pool.maxZ) / 2)).toBeCloseTo(POOL_RIM, 1);
    for (const sign of SIGNS) expect(topAt(sign.at[0], sign.at[1]), sign.text).toBeGreaterThan(2);
    for (const [x, z] of CANOPY_POSTS) {
      const hit = new Raycaster(new Vector3(x, 2, z + 1), new Vector3(0, 0, -1)).intersectObject(details, true)[0];
      expect(hit?.distance).toBeCloseTo(0.915, 1);
    }
  });
});

describe("building-kit.glb", () => {
  let scene: Object3D;
  beforeAll(async () => {
    scene = (await load("buildingKit")).scene;
    scene.updateMatrixWorld(true);
  });

  it("has a ground floor, two storeys and a roof for four styles, stacked at their modelled heights", () => {
    const names = STYLES.flatMap((s) => [`Base_${s}`, `Storey_${s}`, `Storey2_${s}`, `Roof_${s}`]);
    expect(readKitPieces(scene, [...names, "Pad"]).size).toBe(17);
    for (const s of STYLES) {
      expect(boundsOf(scene, `Base_${s}`).max.y).toBeCloseTo(4.2, 1);
      expect(boundsOf(scene, `Storey_${s}`).max.y).toBeCloseTo(3.6, 1);
      expect(boundsOf(scene, `Roof_${s}`).min.y).toBeCloseTo(0, 1);
    }
  });

  it("keeps the walls inside the 9 m footprint up to head height", () => {
    for (const s of STYLES) {
      const point = new Vector3();
      scene.getObjectByName(`Base_${s}`)!.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const position = o.geometry.getAttribute("position");
        for (let i = 0; i < position.count; i += 1) {
          point.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
          if (point.y < 2.4) expect(Math.max(Math.abs(point.x), Math.abs(point.z)), `Base_${s}`).toBeLessThanOrEqual(4.56);
        }
      });
    }
  });
});

describe("street-props.glb", () => {
  let scene: Object3D;
  beforeAll(async () => {
    scene = (await load("streetProps")).scene;
  });

  it("contains every piece, standing on the ground", () => {
    expect(readKitPieces(scene, PROPS).size).toBe(PROPS.length);
    for (const name of PROPS.filter((n) => n !== "Bush")) {
      const { min } = boundsOf(scene, name);
      expect(min.y, name).toBeGreaterThan(-0.01);
      expect(min.y, name).toBeLessThan(0.06); // the bin has a 5 cm shadow gap
    }
  });

  it("is drawn with one batch per surface group, by distance", () => {
    const placements = [
      { piece: "Bench", x: 0, y: 0, z: 0, yaw: 0, scale: 1 },
      { piece: "Bench", x: 200, y: 0, z: 0, yaw: 0, scale: 1 },
      { piece: "Street_Tree", x: 0, y: 0, z: 5, yaw: 0, scale: 1, far: { piece: "Tree_Lite", beyond: 60 } },
    ];
    const batches = buildKitBatches(scene, placements, new MaterialLibrary(null), {
      castShadow: true,
      shadowless: ["plain"],
      reach: (piece) => (piece === "Bench" ? 50 : Infinity),
    });
    const named = (name: string) => batches.meshes.find((m) => m.name === `kit-${name}`) as BatchedMesh;
    expect(batches.meshes.map((m) => m.name).sort()).toEqual(["kit-foliage", "kit-plain", "kit-wood"]);
    expect([named("plain").castShadow, named("wood").castShadow]).toEqual([false, true]);
    // Instances follow the order of the pieces: two benches, then the tree up close, then the simple tree.
    const shown = () => [0, 1, 2, 3].map((i) => named("wood").getVisibleAt(i));
    batches.updateDetail(new Vector3(0, 2, 8));
    expect(shown()).toEqual([true, false, true, false]);
    batches.updateDetail(new Vector3(200, 2, 8));
    expect(shown()).toEqual([false, true, false, true]);
    batches.dispose();
  });

  it("names the missing piece when a kit does not match the code", () => {
    expect(() => readKitPieces(scene, ["No_Such_Piece"])).toThrow("No_Such_Piece");
  });
});

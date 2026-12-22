import { readFileSync } from "node:fs";
import path from "node:path";
import { Box3, DoubleSide, Mesh, Raycaster, Vector3, type Intersection, type Material, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { beforeAll, describe, expect, it } from "vitest";
import { LANDMARK_BUILDINGS } from "../../src/features/world/config/buildings";
import { skylineNode } from "../../src/features/world/config/landmarks";
import { MODEL_ASSETS, type AssetId } from "../../src/three/loaders/assetRegistry";
import { isLibraryMaterial, MaterialLibrary } from "../../src/three/materials/materialLibrary";
import { Skyline } from "../../src/three/materials/skyline";

async function load(id: AssetId): Promise<Object3D> {
  const buffer = readFileSync(path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS[id].path));
  const bytes = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
  const { scene } = await new Promise<{ scene: Object3D }>((resolve, reject) =>
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(bytes, "", resolve, reject),
  );
  scene.updateMatrixWorld(true);
  // Rays must also find faces that point away, to notice inside-out surfaces.
  scene.traverse((o) => o instanceof Mesh && ((o.material as Material).side = DoubleSide));
  return scene;
}

const materialOf = (hit: Intersection) => ((hit.object as Mesh).material as Material).name;
const boxOf = (root: Object3D) => new Box3().setFromObject(root, true);

const facing = (hit: Intersection, direction: Vector3) => hit.face!.normal.clone().transformDirection(hit.object.matrixWorld).dot(direction);

/** How far anything lower than `height` sticks out of the footprint (half the diameter, or width and depth). */
function reachBelow(root: Object3D, height: number, footprint: number | readonly [number, number]): number {
  let reach = -Infinity;
  const v = new Vector3();
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const position = o.geometry.getAttribute("position");
    for (let i = 0; i < position.count; i += 1) {
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld);
      if (v.y > height) continue;
      const out = typeof footprint === "number" ? Math.hypot(v.x, v.z) - footprint : Math.max(Math.abs(v.x) - footprint[0] / 2, Math.abs(v.z) - footprint[1] / 2);
      reach = Math.max(reach, out);
    }
  });
  return reach;
}

/** First surfaces met by a grid of rays from above and from all four sides. */
function visibleFrom(root: Object3D): Array<{ hit: Intersection; direction: Vector3 }> {
  const box = boxOf(root);
  const found: Array<{ hit: Intersection; direction: Vector3 }> = [];
  const cast = (origin: Vector3, direction: Vector3) => {
    const hits = new Raycaster(origin, direction).intersectObject(root, true);
    // Cloth has a face on either side at the same place: judge the one that faces the ray.
    const hit = hits.find((h) => h.distance < hits[0]!.distance + 0.002 && facing(h, direction) < 0) ?? hits[0];
    if (hit) found.push({ hit, direction });
  };
  const steps = 14;
  for (let i = 0; i < steps; i += 1) {
    for (let j = 0; j < steps; j += 1) {
      const at = (min: number, max: number, n: number) => min + ((n + 0.43) / steps) * (max - min);
      cast(new Vector3(at(box.min.x, box.max.x, i), 100, at(box.min.z, box.max.z, j)), new Vector3(0, -1, 0));
      for (const s of [-1, 1]) {
        cast(new Vector3(at(box.min.x, box.max.x, i), at(0, box.max.y, j), s * 60), new Vector3(0, 0, -s));
        cast(new Vector3(s * 60, at(0, box.max.y, j), at(box.min.z, box.max.z, i)), new Vector3(-s, 0, 0));
      }
    }
  }
  return found;
}

let far: Object3D;
beforeAll(async () => {
  far = await load("landmarksFar");
});

describe.each(LANDMARK_BUILDINGS)("$name model", (building) => {
  let scene: Object3D;
  let distant: Object3D;
  beforeAll(async () => {
    scene = await load(building.assetId);
    distant = far.getObjectByName(skylineNode(building))!;
  });

  it("uses library materials only, near and far", () => {
    for (const root of [scene, distant]) {
      root.traverse((o) => {
        if (o instanceof Mesh) expect(isLibraryMaterial((o.material as Material).name), (o.material as Material).name).toBe(true);
      });
    }
  });

  it("fills the registry footprint and height without leaving them", () => {
    for (const root of [scene, distant]) {
      const { min, max } = boxOf(root);
      const [w, d] = building.size;
      expect(min.y).toBeCloseTo(0, 1);
      expect(max.y).toBeGreaterThan(building.height - 0.6);
      expect(max.y).toBeLessThan(building.height + 0.5);
      for (const [low, high, size] of [[min.x, max.x, w], [min.z, max.z, d]] as const) {
        expect(high - low).toBeGreaterThan(size - 0.6);
        // Canopies reach out over the pavement, above head height.
        expect(Math.max(-low, high)).toBeLessThan(size / 2 + 0.7);
      }
      expect(reachBelow(root, 2.5, building.round ? building.size[0] / 2 : building.size)).toBeLessThan(0.2);
    }
  });

  it("keeps its outline when the simple version takes over", () => {
    const a = boxOf(scene);
    const b = boxOf(distant);
    expect(a.min.distanceTo(b.min)).toBeLessThan(0.4);
    expect(a.max.distanceTo(b.max)).toBeLessThan(0.4);
  });

  it("shows no inside-out surfaces from above or from the sides", () => {
    for (const root of [scene, distant]) {
      const wrong = visibleFrom(root).filter(({ hit, direction }) => {
        // Leaves are drawn from both sides; a clear railing seen from behind just vanishes.
        if (/Leaves|LeafTip|Glass$/.test(materialOf(hit))) return false;
        return facing(hit, direction) > 1e-3;
      });
      expect(wrong.map(({ hit }) => `${materialOf(hit)} at ${hit.point.toArray().map((v) => v.toFixed(1)).join(", ")}`)).toEqual([]);
    }
  });

  it("has no two surfaces fighting for the same place", () => {
    const seen = new Set<string>();
    for (const { hit, direction } of visibleFrom(scene)) {
      const solid = new Raycaster(hit.point.clone().addScaledVector(direction, -1), direction)
        .intersectObject(scene, true)
        .filter((h) => !/Glass$|Leaves|LeafTip/.test(materialOf(h)) && facing(h, direction) < -0.1);
      const rival = solid.find(
        (h) => h.distance < solid[0]!.distance + 0.004 && materialOf(h) !== materialOf(solid[0]!) && h.face!.normal.dot(solid[0]!.face!.normal) > 0.99,
      );
      if (rival) seen.add(`${materialOf(solid[0]!)} and ${materialOf(rival)} at ${rival.point.toArray().map((v) => v.toFixed(1)).join(", ")}`);
    }
    expect([...seen]).toEqual([]);
  });

  it.runIf(building.id === "open-source-lab")("keeps the timber fins behind the concrete corner posts", () => {
    for (const root of [scene, distant]) {
      for (const side of [-1, 1]) {
        // The strip where the first fin and the corner post of each wing overlap.
        const hits = new Raycaster(new Vector3(side * 8.735, 3, 14), new Vector3(0, 0, -1)).intersectObject(root, true);
        const front = (name: string) => hits.find((h) => materialOf(h) === name)!.point.z;
        expect(front("CA_Concrete") - front("CA_Wood")).toBeGreaterThan(0.01);
      }
    }
  });

  it("has its door in the middle of the south side", () => {
    const eye = new Vector3(0.45, 1.5, building.size[1] / 2 + 3);
    const hit = new Raycaster(eye, new Vector3(0, 0, -1)).intersectObject(scene, true)[0]!;
    if (building.id === "developer-tower") {
      // Its portal, canopy and lit doorway belong to city-streets.glb: the model must leave room for them.
      for (let x = -3.3; x <= 3.3; x += 0.3) {
        for (const y of [0.9, 2, 3, 4]) {
          const behind = new Raycaster(new Vector3(x, y, 14), new Vector3(0, 0, -1)).intersectObject(scene, true)[0]!;
          expect(behind.point.z, `${x}, ${y}`).toBeLessThan(8.74);
        }
      }
      return;
    }
    expect(materialOf(hit)).toBe("CA_Glass");
    expect(building.size[1] / 2 - hit.point.z).toBeLessThan(1.5);
  });
});

describe("skyline mesh", () => {
  const build = (hiddenCast: boolean) =>
    new Skyline(
      LANDMARK_BUILDINGS.map((b) => ({ id: b.id, node: far.getObjectByName(skylineNode(b))!, position: b.center })),
      new MaterialLibrary(null),
      { castShadow: true, hiddenCast },
    );
  const drawRange = (skyline: Skyline, pass: "onBeforeRender" | "onBeforeShadow") => {
    (skyline.mesh[pass] as () => void)();
    return skyline.mesh.geometry.drawRange.count;
  };
  /** Horizontal box of what the colour pass draws. */
  const covers = (skyline: Skyline, [x, z]: readonly [number, number]) => {
    drawRange(skyline, "onBeforeRender");
    const { index, attributes } = skyline.mesh.geometry;
    for (let i = 0; i < skyline.mesh.geometry.drawRange.count; i += 1) {
      const v = index!.getX(i);
      if (Math.hypot(attributes.position!.getX(v) - x, attributes.position!.getZ(v) - z) < 16) return true;
    }
    return false;
  };

  it("leaves out exactly the building that is shown in detail, and brings it back", () => {
    const skyline = build(false);
    const all = skyline.triangles;
    const [tower, , , , academy] = LANDMARK_BUILDINGS;
    skyline.setHidden(academy!.id, true);
    expect(skyline.triangles).toBeLessThan(all);
    expect(covers(skyline, academy!.center)).toBe(false);
    expect(covers(skyline, tower!.center)).toBe(true);
    skyline.setHidden(academy!.id, false);
    expect(skyline.triangles).toBe(all);
    expect(covers(skyline, academy!.center)).toBe(true);
  });

  it("keeps hidden buildings in the shadow pass only when asked to", () => {
    for (const hiddenCast of [true, false]) {
      const skyline = build(hiddenCast);
      const all = skyline.triangles * 3;
      skyline.setHidden("company-hq", true);
      expect(drawRange(skyline, "onBeforeRender")).toBeLessThan(all);
      expect(drawRange(skyline, "onBeforeShadow") === all).toBe(hiddenCast);
    }
  });
});

import { BatchedMesh, Color, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Material, type MeshStandardMaterial, type Object3D } from "three";
import { isLibraryMaterial, type LibraryMaterialName, type MaterialLibrary } from "../materials/materialLibrary";
import { bakeGeometry, writeSurfaceValues } from "../materials/mergedSurface";
import { surfaceGroupOf, type SurfaceGroup } from "../materials/surfaceGroups";

/** One placed kit piece. `piece` is a node name in the kit GLB. */
export interface KitPlacement {
  piece: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number | readonly [number, number, number];
  tint?: string;
  /** Simpler piece drawn instead once the camera is farther away than `beyond` metres. */
  far?: { piece: string; beyond: number };
}

export interface KitPart {
  material: LibraryMaterialName;
  geometry: BufferGeometry;
}

/** Walls take a building's tint; glass, metal and lights keep their library colour. */
const TINTED: ReadonlySet<LibraryMaterialName> = new Set(["CA_Facade", "CA_Stone", "CA_Concrete"]);
/** Flat or tiny parts whose shadow nobody would see. */
const NO_SHADOW: readonly SurfaceGroup[] = ["blades", "paving", "grass", "asphalt", "glass"];

/** Reads the named pieces out of a kit GLB. Throws on a missing piece or a material outside the library. */
export function readKitPieces(scene: Object3D, names: Iterable<string>): Map<string, KitPart[]> {
  scene.updateMatrixWorld(true);
  const pieces = new Map<string, KitPart[]>();
  for (const name of names) {
    const node = scene.getObjectByName(name);
    if (!node) throw new Error(`Kit piece not found: ${name}`);
    const parts: KitPart[] = [];
    node.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const material = (object.material as Material).name;
      if (!isLibraryMaterial(material)) throw new Error(`${name}: ${material} is not a library material`);
      parts.push({ material, geometry: bakeGeometry(object) });
    });
    pieces.set(name, parts);
  }
  return pieces;
}

const ready = new WeakMap<Object3D, WeakMap<MaterialLibrary, Map<string, KitPart[]>>>();

/**
 * The pieces with their surface values, read once per loaded kit: the open world builds a new set of batches from the
 * same pieces every time the player crosses into another square. Batches copy them, so they never reach the graphics card.
 */
function preparedPieces(scene: Object3D, library: MaterialLibrary, names: Iterable<string>): Map<string, KitPart[]> {
  let byLibrary = ready.get(scene);
  if (!byLibrary) ready.set(scene, (byLibrary = new WeakMap()));
  let known = byLibrary.get(library);
  if (!known) byLibrary.set(library, (known = new Map()));
  const wanted = [...names];
  for (const [name, parts] of readKitPieces(scene, wanted.filter((name) => !known.has(name)))) {
    for (const { geometry, material } of parts) writeSurfaceValues(geometry, library.valuesOf(material));
    known.set(name, parts);
  }
  return new Map(wanted.map((name) => [name, known.get(name)!]));
}

export interface KitDrawOptions {
  castShadow: boolean;
  /** Groups whose shadow is hidden by the parts around them. */
  shadowless?: readonly SurfaceGroup[];
  /** Draws leaves with the untextured parts: one call less, for kits where they are a minor detail. */
  plainFoliage?: boolean;
  /** Distance in metres beyond which a part is too small to see and is not drawn. Default: always drawn. */
  reach?: (piece: string, material: LibraryMaterialName) => number;
  /** Adjusts this kit's own copy of a material before it is first drawn. */
  prepareMaterial?: (group: SurfaceGroup, material: MeshStandardMaterial) => void;
}

export interface KitBatches {
  meshes: BatchedMesh[];
  /** Hides and shows parts by distance to the camera. Cheap enough to call whenever the camera has moved a few metres. */
  updateDetail: (camera: Vector3) => void;
  dispose: () => void;
}

interface Ranged {
  mesh: BatchedMesh;
  instance: number;
  x: number;
  y: number;
  z: number;
  /** Drawn while the camera distance is within [from, to). */
  fromSq: number;
  toSq: number;
  visible: boolean;
}

/**
 * Draws any number of placed pieces with one BatchedMesh per surface group: one draw call each, with
 * culling per piece. Materials are clones that share the library's maps, so the shared originals
 * do not switch shader programs between batched and plain meshes every frame.
 */
export function buildKitBatches(
  scene: Object3D,
  placements: readonly KitPlacement[],
  library: MaterialLibrary,
  { castShadow, shadowless = [], plainFoliage = false, reach = () => Infinity, prepareMaterial }: KitDrawOptions,
): KitBatches {
  interface Use {
    placement: number;
    from: number;
    to: number;
  }
  const placed = new Map<string, Use[]>();
  const use = (piece: string, entry: Use) => {
    const list = placed.get(piece);
    if (list) list.push(entry);
    else placed.set(piece, [entry]);
  };
  placements.forEach((p, placement) => {
    use(p.piece, { placement, from: 0, to: p.far?.beyond ?? Infinity });
    if (p.far) use(p.far.piece, { placement, from: p.far.beyond, to: Infinity });
  });
  const matrices = placements.map((p) => {
    const scale = typeof p.scale === "number" ? new Vector3().setScalar(p.scale) : new Vector3(...p.scale);
    return new Matrix4().compose(new Vector3(p.x, p.y, p.z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), p.yaw), scale);
  });

  const byGroup = new Map<SurfaceGroup, { piece: string; material: LibraryMaterialName; geometry: BufferGeometry; uses: readonly Use[] }[]>();
  for (const [piece, parts] of preparedPieces(scene, library, placed.keys())) {
    for (const { material, geometry } of parts) {
      let group = surfaceGroupOf(material);
      if (plainFoliage && group === "foliage") group = "plain";
      const list = byGroup.get(group) ?? [];
      list.push({ piece, material, geometry, uses: placed.get(piece) ?? [] });
      byGroup.set(group, list);
    }
  }

  const color = new Color();
  const ranged: Ranged[] = [];
  const meshes = [...byGroup].map(([group, parts]) => {
    const total = (count: (part: (typeof parts)[number]) => number) => parts.reduce((sum, part) => sum + count(part), 0);
    const shared = library.surface(group);
    const material = shared.clone();
    // clone() leaves out the shader hooks.
    material.onBeforeCompile = shared.onBeforeCompile;
    material.customProgramCacheKey = shared.customProgramCacheKey;
    prepareMaterial?.(group, material);
    const mesh = new BatchedMesh(
      total((p) => p.uses.length),
      total((p) => p.geometry.getAttribute("position").count),
      total((p) => p.geometry.index?.count ?? 0),
      material,
    );
    mesh.name = `kit-${group}`;
    mesh.sortObjects = false;
    mesh.castShadow = castShadow && !NO_SHADOW.includes(group) && !shadowless.includes(group);
    mesh.receiveShadow = true;
    const tinted = parts.some((p) => TINTED.has(p.material));
    for (const { piece, material: name, geometry, uses } of parts) {
      const geometryId = mesh.addGeometry(geometry);
      const distance = reach(piece, name);
      for (const { placement: i, from, to } of uses) {
        const instance = mesh.addInstance(geometryId);
        mesh.setMatrixAt(instance, matrices[i]!);
        const end = Math.min(distance, to);
        if (from > 0 || Number.isFinite(end)) {
          const { x, y, z } = placements[i]!;
          ranged.push({ mesh, instance, x, y, z, fromSq: from * from, toSq: end * end, visible: true });
        }
        if (tinted) mesh.setColorAt(instance, color.set((TINTED.has(name) && placements[i]!.tint) || "#ffffff"));
      }
    }
    mesh.computeBoundingSphere();
    return mesh;
  });

  return {
    meshes,
    updateDetail(camera) {
      for (const part of ranged) {
        const distanceSq = (part.x - camera.x) ** 2 + (part.y - camera.y) ** 2 + (part.z - camera.z) ** 2;
        const visible = distanceSq >= part.fromSq && distanceSq < part.toSq;
        if (visible === part.visible) continue;
        part.visible = visible;
        part.mesh.setVisibleAt(part.instance, visible);
      }
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        (mesh.material as Material).dispose();
        mesh.dispose();
      }
    },
  };
}

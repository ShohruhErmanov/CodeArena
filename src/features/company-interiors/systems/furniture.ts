import { BufferAttribute, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { atOnce } from "@/lib/inSteps";
import { floatsOf } from "@/three/geometry/attributes";
import { isLibraryMaterial, type LibraryMaterialName, type MaterialLibrary } from "@/three/materials/materialLibrary";
import { bakeGeometry, writeSurfaceValues } from "@/three/materials/mergedSurface";
import { surfaceGroupOf, type SurfaceGroup } from "@/three/materials/surfaceGroups";
import { ARCHETYPES } from "../data/archetypes";
import type { CompanyInterior } from "../data/companies";
import type { InteriorLayout } from "../types";
import { roomAt } from "./interiorPlan";

/** Parts of one node, joined per surface group. `extra` is the attribute the lighting needs: the lightmap place or the occlusion. */
export function partsOf(root: Object3D, library: MaterialLibrary, extra: "uv1" | "occlusion", swap: Readonly<Record<string, string>> = {}): Map<SurfaceGroup, BufferGeometry> {
  const parts = new Map<SurfaceGroup, BufferGeometry[]>();
  root.updateWorldMatrix(true, true);
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const original = (object.material as MeshStandardMaterial).name;
    const name = swap[original] ?? original;
    if (!isLibraryMaterial(name)) throw new Error(`${root.name}: ${name} is not a library material`);
    const geometry = writeSurfaceValues(bakeGeometry(object), library.valuesOf(name as LibraryMaterialName));
    const { count } = geometry.getAttribute("position");
    if (extra === "uv1") {
      const source = object.geometry.getAttribute("uv1");
      if (!source) throw new Error(`${root.name}: no lightmap coordinates`);
      geometry.setAttribute("uv1", new BufferAttribute(floatsOf(source, 2), 2));
    } else {
      const source = object.geometry.getAttribute("color");
      geometry.setAttribute("occlusion", new BufferAttribute(source ? floatsOf(source, 1) : new Float32Array(count).fill(1), 1));
    }
    const group = surfaceGroupOf(name as LibraryMaterialName);
    parts.set(group, [...(parts.get(group) ?? []), geometry]);
  });
  return new Map([...parts].map(([group, list]) => {
    const merged = mergeGeometries(list);
    if (!merged) throw new Error(`${root.name}: could not merge ${group}`);
    list.forEach((g) => g.dispose());
    return [group, merged] as const;
  }));
}

export function node(scenes: readonly Object3D[], name: string): Object3D {
  const found = scenes.map((scene) => scene.getObjectByName(name)).find((o) => o !== undefined);
  if (!found) throw new Error(`The interior models have no ${name}`);
  return found;
}

export interface Placement {
  piece: string;
  /** null: drawn whichever floor is seen. */
  floor: string | null;
  matrix: Matrix4;
  light: number;
}

/** Pieces that move every frame: always drawn detailed. */
const MOVING = new Set(["entrance-leaf", "room-leaf", "lift-cab", "lift-door", "coffee-cup"]);

/** The one that brews: a building has one coffee machine that can be used. */
export const machineOf = (layout: InteriorLayout) => layout.items.find((i) => i.piece === "coffee-machine");

const UP = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);
const standing = (x: number, y: number, z: number, yaw: number): Matrix4 => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, yaw), ONE);

/** Furniture from the layout, plus the moving parts every interior has. */
function placementsOf(layout: InteriorLayout): Map<string, Placement> {
  const placements = new Map<string, Placement>();
  for (const item of layout.items) {
    const floor = layout.floors.find((f) => f.id === item.floor)!;
    placements.set(item.id, {
      piece: item.piece,
      floor: item.floor,
      matrix: standing(item.at[0], floor.y + (item.y ?? 0), item.at[1], ((item.rot ?? 0) * Math.PI) / 180),
      light: roomAt(layout, item.floor, item.at[0], item.at[1])?.light ?? 1,
    });
  }
  const moving = (key: string, piece: string, floor: string | null = null) => placements.set(key, { piece, floor, matrix: new Matrix4(), light: 1 });
  moving("entrance-west", "entrance-leaf");
  moving("entrance-east", "entrance-leaf");
  for (const door of layout.doors) moving(door.id, "room-leaf", layout.walls.find((w) => w.id === door.wall)!.floor ?? null);
  if (layout.lift) {
    moving("cab", "lift-cab");
    moving("cab-west", "lift-door");
    moving("cab-east", "lift-door");
    for (const floor of layout.floors) {
      moving(`shaft-west-${floor.id}`, "lift-door");
      moving(`shaft-east-${floor.id}`, "lift-door");
    }
  }
  const machine = machineOf(layout);
  if (machine) moving("cup", "coffee-cup", machine.floor);
  return placements;
}

/** Everything that can be moved or left out in one interior, cut out of the kits and joined per surface group. */
export interface Furniture {
  placements: ReadonlyMap<string, Placement>;
  pieces: ReadonlyMap<string, ReadonlyMap<SurfaceGroup, BufferGeometry>>;
  /** Furniture from the layout. The doors and the lift move, and are near whenever they matter. */
  fixed: ReadonlySet<string>;
  /** What is drawn of a part from afar, null for nothing. Parts that are not listed look the same everywhere. */
  far: Map<BufferGeometry, BufferGeometry | null>;
}

/** Cuts the furniture of a building out of the kits, piece by piece. The loaded files are only read. */
export function* furnitureSteps({ archetype, layout }: CompanyInterior, kits: readonly Object3D[], library: MaterialLibrary): Generator<void, Furniture, void> {
  const swap = { ...ARCHETYPES[archetype].materials, ...layout.theme?.furniture };
  const placements = placementsOf(layout);
  const pieces = new Map<string, Map<SurfaceGroup, BufferGeometry>>();
  for (const { piece } of placements.values()) {
    if (pieces.has(piece)) continue;
    pieces.set(piece, partsOf(node(kits, piece), library, "occlusion", swap));
    yield;
  }
  const fixed = new Set([...placements.values()].filter((p) => p.floor !== null && !MOVING.has(p.piece)).map((p) => p.piece));
  return { placements, pieces, fixed, far: new Map() };
}

export const cutFurniture = (company: CompanyInterior, kits: readonly Object3D[], library: MaterialLibrary): Furniture => atOnce(furnitureSteps(company, kits, library));

/** Adds the versions for afar. Without this step every piece stays detailed. */
export async function simplifyFurniture(furniture: Furniture, simplify: (geometry: BufferGeometry) => Promise<BufferGeometry | "same" | "none">): Promise<void> {
  const parts = [...furniture.fixed].flatMap((name) => [...furniture.pieces.get(name)!.values()]);
  await Promise.all(parts.map(async (part) => {
    const far = await simplify(part);
    if (far !== "same") furniture.far.set(part, far === "none" ? null : far);
  }));
}

/** The view keeps copies of its own on the graphics card, so this can go as soon as it is built. */
export function disposeFurniture({ pieces, far }: Furniture): void {
  for (const parts of pieces.values()) for (const geometry of parts.values()) geometry.dispose();
  for (const geometry of far.values()) geometry?.dispose();
}

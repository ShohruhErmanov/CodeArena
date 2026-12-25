import { BatchedMesh, BufferAttribute, Color, Group, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type MeshStandardMaterial, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bakeGeometry, writeSurfaceValues } from "@/three/materials/mergedSurface";
import { isLibraryMaterial, type LibraryMaterialName, type MaterialLibrary } from "@/three/materials/materialLibrary";
import { surfaceGroupOf, type SurfaceGroup } from "@/three/materials/surfaceGroups";
import { ARCHETYPES } from "../data/archetypes";
import type { InteriorLayout } from "../types";
import { OPEN_ANGLE } from "./doors";
import { cupReady } from "./interiorLoop";
import { roomAt } from "./interiorPlan";
import type { InteriorSession } from "./interiorState";
import { InteriorMaterials, type Lightmap } from "./interiorMaterials";

/** Brightness of the ceiling light on furniture, matched to the baked rooms. */
const BRIGHTNESS = 2.4;
const UP = new Vector3(0, 1, 0);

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
      const uv = new Float32Array(count * 2);
      for (let i = 0; i < count; i += 1) uv.set([source.getX(i), source.getY(i)], i * 2);
      geometry.setAttribute("uv1", new BufferAttribute(uv, 2));
    } else {
      const source = object.geometry.getAttribute("color");
      geometry.setAttribute("occlusion", new BufferAttribute(Float32Array.from({ length: count }, (_, i) => (source ? source.getX(i) : 1)), 1));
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

function node(scene: Object3D, name: string): Object3D {
  const found = scene.getObjectByName(name);
  if (!found) throw new Error(`The interior models have no ${name}`);
  return found;
}

interface Placement {
  piece: string;
  /** null: drawn whichever floor is seen. */
  floor: string | null;
  matrix: Matrix4;
  light: number;
}

/** A placed piece: one instance in the batch of every surface group it has parts in. */
interface Placed {
  floor: string | null;
  instances: { batch: BatchedMesh; id: number }[];
}

const matrix = new Matrix4();
const position = new Vector3();
const rotation = new Quaternion();
const ONE = new Vector3(1, 1, 1);
const NONE = new Vector3(0, 0, 0);
const at = (x: number, y: number, z: number, yaw = 0, scale = ONE): Matrix4 => matrix.compose(position.set(x, y, z), rotation.setFromAxisAngle(UP, yaw), scale);

/**
 * Draws one interior: rooms with baked light, and every piece of furniture and every moving part in one batch per
 * surface group. The loaded files are only read, so they can be released on their own.
 */
export class InteriorView {
  readonly group = new Group();
  private readonly materials: InteriorMaterials;
  private readonly batches: BatchedMesh[] = [];
  private readonly placed = new Map<string, Placed>();
  private shownFloors = "";

  constructor(private readonly session: InteriorSession, rooms: Object3D, kit: Object3D, library: MaterialLibrary, lightmap: Lightmap) {
    const { layout, company, origin } = session.plan;
    const archetype = ARCHETYPES[company.archetype];
    this.materials = new InteriorMaterials(library, lightmap, archetype, BRIGHTNESS);
    this.group.name = `interior-${company.id}`;
    this.group.position.set(origin[0], 0, origin[1]);

    for (const name of ["shell", "trim", "glass"] as const) {
      const baked = name === "shell";
      for (const [group, geometry] of partsOf(node(rooms, name), library, baked ? "uv1" : "occlusion")) {
        const mesh = new Mesh(geometry, this.materials.get(group, baked));
        mesh.name = `${name}-${group}`;
        if (group === "glass") mesh.renderOrder = 2;
        this.group.add(mesh);
      }
    }
    this.furnish(kit, library, archetype.materials, placementsOf(layout));
    this.update();
  }

  private furnish(kit: Object3D, library: MaterialLibrary, swap: Readonly<Record<string, string>>, placements: ReadonlyMap<string, Placement>): void {
    const pieces = new Map([...new Set([...placements.values()].map((p) => p.piece))].map((name) => [name, partsOf(node(kit, name), library, "occlusion", swap)]));
    const groups = new Set([...pieces.values()].flatMap((parts) => [...parts.keys()]));
    for (const group of groups) {
      const geometries = [...pieces].flatMap(([name, parts]) => (parts.has(group) ? [[name, parts.get(group)!] as const] : []));
      const users = [...placements].filter(([, p]) => pieces.get(p.piece)!.has(group));
      const sum = (count: (g: BufferGeometry) => number) => geometries.reduce((total, [, g]) => total + count(g), 0);
      const batch = new BatchedMesh(users.length, sum((g) => g.getAttribute("position").count), sum((g) => g.index!.count), this.materials.get(group, false));
      batch.name = `furniture-${group}`;
      batch.sortObjects = false;
      batch.frustumCulled = false; // every piece is culled on its own
      if (group === "glass") batch.renderOrder = 1;
      const ids = new Map(geometries.map(([name, geometry]) => [name, batch.addGeometry(geometry)]));
      const tint = new Color();
      for (const [key, placement] of users) {
        const id = batch.addInstance(ids.get(placement.piece)!);
        batch.setMatrixAt(id, placement.matrix);
        batch.setColorAt(id, tint.setScalar(placement.light));
        const entry = this.placed.get(key) ?? { floor: placement.floor, instances: [] };
        entry.instances.push({ batch, id });
        this.placed.set(key, entry);
      }
      this.batches.push(batch);
      this.group.add(batch);
    }
    for (const parts of pieces.values()) for (const geometry of parts.values()) geometry.dispose();
  }

  private move(key: string, to: Matrix4): void {
    for (const { batch, id } of this.placed.get(key)!.instances) batch.setMatrixAt(id, to);
  }

  /** Hides the furniture of floors nobody can see. */
  showFloors(floors: readonly string[]): void {
    const key = floors.join();
    if (key === this.shownFloors) return;
    this.shownFloors = key;
    for (const { floor, instances } of this.placed.values()) {
      const visible = floor === null || floors.includes(floor);
      for (const { batch, id } of instances) batch.setVisibleAt(id, visible);
    }
  }

  /** Doors, lift and coffee cup, once per frame. */
  update(): void {
    const { plan, entrance, doors, lift } = this.session;
    const { layout } = plan;
    const ground = layout.floors[0]!;
    const { z } = layout.entrance;
    this.move("entrance-west", at(-1.22, ground.y, z, entrance.west.amount * OPEN_ANGLE));
    this.move("entrance-east", at(1.22, ground.y, z, Math.PI + entrance.east.amount * OPEN_ANGLE));
    for (const door of doors) this.move(door.plan.spec.id, at(door.plan.hinge[0], door.plan.floor.y, door.plan.hinge[1], door.yaw));
    const [cx, cz] = layout.lift.center;
    this.move("cab", at(cx, lift.y, cz));
    const slide = lift.doors * lift.doors * (3 - 2 * lift.doors) * 0.49;
    for (const floor of layout.floors) {
      const open = floor === lift.floor && lift.phase !== "moving" ? slide : 0;
      this.move(`shaft-west-${floor.id}`, at(cx - 0.26 - open, floor.y, layout.lift.frontZ));
      this.move(`shaft-east-${floor.id}`, at(cx + 0.26 + open, floor.y, layout.lift.frontZ));
    }
    const cabFront = cz + layout.lift.cab[1] / 2 + 0.06;
    this.move("cab-west", at(cx - 0.26 - slide, lift.y, cabFront));
    this.move("cab-east", at(cx + 0.26 + slide, lift.y, cabFront));
    const machine = layout.items.find((i) => i.piece === "coffee-machine");
    if (machine) this.move("cup", at(machine.at[0], ground.y + (machine.y ?? 0) + 0.059, machine.at[1] + 0.13, -0.8, cupReady(this.session) ? ONE : NONE));
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const child of this.group.children) if (child instanceof Mesh && !(child instanceof BatchedMesh)) child.geometry.dispose();
    for (const batch of this.batches) batch.dispose();
    this.materials.dispose();
  }
}

/** Furniture from the layout, plus the moving parts every interior has. */
function placementsOf(layout: InteriorLayout): Map<string, Placement> {
  const placements = new Map<string, Placement>();
  for (const item of layout.items) {
    const floor = layout.floors.find((f) => f.id === item.floor)!;
    placements.set(item.id, {
      piece: item.piece,
      floor: item.floor,
      matrix: at(item.at[0], floor.y + (item.y ?? 0), item.at[1], ((item.rot ?? 0) * Math.PI) / 180).clone(),
      light: roomAt(layout, item.floor, item.at[0], item.at[1])?.light ?? 1,
    });
  }
  const moving = (key: string, piece: string, floor: string | null = null) => placements.set(key, { piece, floor, matrix: new Matrix4(), light: 1 });
  moving("entrance-west", "entrance-leaf");
  moving("entrance-east", "entrance-leaf");
  for (const door of layout.doors) moving(door.id, "room-leaf", layout.walls.find((w) => w.id === door.wall)!.floor ?? null);
  moving("cab", "lift-cab");
  moving("cab-west", "lift-door");
  moving("cab-east", "lift-door");
  for (const floor of layout.floors) {
    moving(`shaft-west-${floor.id}`, "lift-door");
    moving(`shaft-east-${floor.id}`, "lift-door");
  }
  if (layout.items.some((i) => i.piece === "coffee-machine")) moving("cup", "coffee-cup", layout.floors[0]!.id);
  return placements;
}

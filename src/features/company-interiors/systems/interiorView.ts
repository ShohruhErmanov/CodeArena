import { BatchedMesh, Color, Group, Matrix4, Mesh, Quaternion, Vector3, type BufferGeometry, type Object3D } from "three";
import { isFar } from "@/three/geometry/farVersion";
import type { MaterialLibrary } from "@/three/materials/materialLibrary";
import { ARCHETYPES } from "../data/archetypes";
import { OPEN_ANGLE } from "./doors";
import { cutFurniture, disposeFurniture, machineOf, node, partsOf, type Furniture } from "./furniture";
import { cupReady } from "./interiorLoop";
import type { InteriorSession } from "./interiorState";
import { InteriorMaterials, type Lightmap } from "./interiorMaterials";

/** Brightness of the ceiling light on furniture, matched to the baked rooms. */
const BRIGHTNESS = 2.4;
const UP = new Vector3(0, 1, 0);

/** One part of a placed piece. `far` is the geometry drawn at a distance, null where the part is then left out. */
interface Instance {
  batch: BatchedMesh;
  id: number;
  near: number;
  far: number | null;
}

/** A placed piece: one instance in the batch of every surface group it has parts in. */
interface Placed {
  floor: string | null;
  instances: Instance[];
  /** Where it stands, for furniture that may be drawn simpler far away; null for the moving parts. */
  at: Vector3 | null;
  shown: boolean;
  far: boolean;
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

  /** Takes the furniture over; it is cut here, without versions for afar, unless that was done before. */
  constructor(private readonly session: InteriorSession, rooms: Object3D, kits: readonly Object3D[], library: MaterialLibrary, lightmap: Lightmap, furniture: Furniture = cutFurniture(session.plan.company, kits, library)) {
    const { company, origin } = session.plan;
    const archetype = ARCHETYPES[company.archetype];
    this.materials = new InteriorMaterials(library, lightmap, archetype, BRIGHTNESS);
    this.group.name = `interior-${company.id}`;
    this.group.position.set(origin[0], 0, origin[1]);

    for (const name of ["shell", "trim", "glass"] as const) {
      const baked = name === "shell";
      for (const [group, geometry] of partsOf(node([rooms], name), library, baked ? "uv1" : "occlusion")) {
        const mesh = new Mesh(geometry, this.materials.get(group, baked ? "baked" : "single"));
        mesh.name = `${name}-${group}`;
        if (group === "glass") mesh.renderOrder = 2;
        this.group.add(mesh);
      }
    }
    this.furnish(furniture);
    this.update();
  }

  private furnish(furniture: Furniture): void {
    const { placements, pieces, fixed } = furniture;
    const groups = new Set([...pieces.values()].flatMap((parts) => [...parts.keys()]));
    for (const group of groups) {
      const geometries = [...pieces].flatMap(([name, parts]) => (parts.has(group) ? [[name, parts.get(group)!] as const] : []));
      const drawn = geometries.flatMap(([, near]) => [near, furniture.far.get(near)].filter((g): g is BufferGeometry => Boolean(g)));
      const users = [...placements].filter(([, p]) => pieces.get(p.piece)!.has(group));
      const sum = (count: (g: BufferGeometry) => number) => drawn.reduce((total, g) => total + count(g), 0);
      const batch = new BatchedMesh(users.length, sum((g) => g.getAttribute("position").count), sum((g) => g.index!.count), this.materials.get(group, "batch"));
      batch.name = `furniture-${group}`;
      batch.sortObjects = false;
      batch.frustumCulled = false; // every piece is culled on its own
      if (group === "glass") batch.renderOrder = 1;
      const ids = new Map(geometries.map(([name, geometry]) => {
        const near = batch.addGeometry(geometry);
        const far = furniture.far.get(geometry);
        return [name, { near, far: far === undefined ? near : far && batch.addGeometry(far) }] as const;
      }));
      const tint = new Color();
      for (const [key, placement] of users) {
        const { near, far } = ids.get(placement.piece)!;
        const id = batch.addInstance(near);
        batch.setMatrixAt(id, placement.matrix);
        batch.setColorAt(id, tint.setScalar(placement.light));
        const at = fixed.has(placement.piece) ? new Vector3().setFromMatrixPosition(placement.matrix) : null;
        const entry = this.placed.get(key) ?? { floor: placement.floor, instances: [], at, shown: true, far: false };
        entry.instances.push({ batch, id, near, far });
        this.placed.set(key, entry);
      }
      this.batches.push(batch);
      this.group.add(batch);
    }
    disposeFurniture(furniture);
  }

  /** Shows or hides a piece's parts, near or far, from its floor and its distance. */
  private draw(entry: Placed): void {
    for (const { batch, id, near, far } of entry.instances) {
      batch.setVisibleAt(id, entry.shown && !(entry.far && far === null));
      if (far !== null && far !== near) batch.setGeometryIdAt(id, entry.far ? far : near);
    }
  }

  private move(key: string, to: Matrix4): void {
    for (const { batch, id } of this.placed.get(key)!.instances) batch.setMatrixAt(id, to);
  }

  /** Hides the furniture of floors nobody can see. */
  showFloors(floors: readonly string[]): void {
    const key = floors.join();
    if (key === this.shownFloors) return;
    this.shownFloors = key;
    for (const entry of this.placed.values()) {
      entry.shown = entry.floor === null || floors.includes(entry.floor);
      this.draw(entry);
    }
  }

  /**
   * Furniture farther from the camera than `reach` (metres, from the quality profile) is drawn in its far version.
   * `camera` is in the world; Infinity keeps every piece detailed.
   */
  showDetail(camera: Vector3, reach: number): void {
    const local = position.copy(camera).sub(this.group.position);
    for (const entry of this.placed.values()) {
      if (!entry.at) continue;
      const far = isFar(entry.far, local.distanceToSquared(entry.at), reach);
      if (far === entry.far) continue;
      entry.far = far;
      this.draw(entry);
    }
  }

  /** Triangles of the furniture as it is drawn now, before the frustum: for the tests and the measurements. */
  furnitureTriangles(): number {
    let total = 0;
    for (const { shown, far: away, instances } of this.placed.values()) {
      if (!shown) continue;
      for (const { batch, near, far } of instances) {
        const geometry = away ? far : near;
        if (geometry !== null) total += batch.getGeometryRangeAt(geometry).indexCount / 3;
      }
    }
    return total;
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
    if (lift && layout.lift) {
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
    }
    const machine = machineOf(layout);
    if (machine) {
      const { y } = layout.floors.find((f) => f.id === machine.floor)!;
      const turn = ((machine.rot ?? 0) * Math.PI) / 180;
      this.move("cup", at(machine.at[0] + Math.sin(turn) * 0.13, y + (machine.y ?? 0) + 0.059, machine.at[1] + Math.cos(turn) * 0.13, turn - 0.8, cupReady(this.session) ? ONE : NONE));
    }
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const child of this.group.children) if (child instanceof Mesh && !(child instanceof BatchedMesh)) child.geometry.dispose();
    for (const batch of this.batches) batch.dispose();
    this.materials.dispose();
  }
}

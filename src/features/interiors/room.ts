import type { CollisionWorld, Collider } from "@/features/character/physics/collision";
import { isRound, pieceSize, RACK } from "./pieceSizes";
import { planOf } from "./homes";
import { siteOf } from "./sites";
import type { InteriorId, InteriorPlan, Opening, Rect, Slab, WallSide } from "./types";

/**
 * The rooms stand where their buildings stand (the city is hidden meanwhile), so the district, the map and the way out
 * stay right. Their floor is above every pavement, so none of the street's heights reach in here.
 */
export const FLOOR_Y = 0.3;
export const WALL = 0.25;
/** Farthest the camera goes from the player inside, metres. */
const CAMERA_REACH = 4.4;

export function toWorld(plan: InteriorPlan, x: number, z: number): [number, number] {
  const [cx, cz] = siteOf(plan.id).center;
  return [cx + x, cz + z];
}

/** Every opening of a wall, the door included. */
export function openingsOf(plan: InteriorPlan, wall: WallSide): Opening[] {
  const { x, width, height } = plan.door;
  const door: Opening[] = wall === "south" ? [{ wall, from: x - width / 2, to: x + width / 2, sill: 0, head: height }] : [];
  return [...door, ...plan.windows.filter((w) => w.wall === wall)].sort((a, b) => a.from - b.from);
}

/** A wall as boxes around its openings: full-height piers between them, a sill below and a lintel above each. */
export function wallSlabs(plan: InteriorPlan, wall: WallSide): Slab[] {
  const [hw, hd] = [plan.width / 2, plan.depth / 2];
  const along = wall === "south" || wall === "north" ? hw + WALL : hd;
  const slab = (from: number, to: number, bottom: number, top: number): Slab => {
    const surface = plan.walls[wall];
    if (wall === "south") return { surface, min: [from, bottom, hd], max: [to, top, hd + WALL] };
    if (wall === "north") return { surface, min: [from, bottom, -hd - WALL], max: [to, top, -hd] };
    if (wall === "east") return { surface, min: [hw, bottom, from], max: [hw + WALL, top, to] };
    return { surface, min: [-hw - WALL, bottom, from], max: [-hw, top, to] };
  };
  const slabs: Slab[] = [];
  let cursor = -along;
  for (const o of openingsOf(plan, wall)) {
    slabs.push(slab(cursor, o.from, 0, plan.height));
    if (o.sill > 0) slabs.push(slab(o.from, o.to, 0, o.sill));
    slabs.push(slab(o.from, o.to, o.head, plan.height));
    cursor = o.to;
  }
  slabs.push(slab(cursor, along, 0, plan.height));
  return slabs;
}

/** What stands on the floor as solids, in room coordinates. Round things are circles. */
export type RoomSolid = { id: string; height: number; tall: boolean } & ({ rect: Rect } | { x: number; z: number; radius: number });

export function roomSolids(plan: InteriorPlan): RoomSolid[] {
  const solids: RoomSolid[] = [];
  const box = (id: string, x: number, z: number, rot: number, [w, height, d]: readonly [number, number, number]) => {
    const sideways = Math.abs(Math.round(rot / 90)) % 2 === 1;
    const [hx, hz] = sideways ? [d / 2, w / 2] : [w / 2, d / 2];
    solids.push({ id, height, tall: height > 1.6, rect: { minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz } });
  };
  plan.furniture.forEach((p, i) => {
    if (p.y) return; // on a table, or hanging
    const base = pieceSize(plan.asset, p.piece);
    if (!base) throw new Error(`${plan.id}: no size for ${p.piece}`);
    const scale = p.scale ?? 1;
    const size = base.map((v) => v * scale) as [number, number, number];
    const id = `${plan.id}-${p.piece}-${i}`;
    if (isRound(p.piece)) solids.push({ id, height: size[1], tall: false, x: p.x, z: p.z, radius: size[0] / 2 });
    else box(id, p.x, p.z, p.rot ?? 0, size);
  });
  plan.racks.forEach((r, i) => box(`${plan.id}-rack-${i}`, r.x, r.z, r.rot, [RACK.width, RACK.height, RACK.depth]));
  plan.slabs.forEach((s, i) => {
    // Panels on a wall and things overhead stop nobody.
    if (s.min[1] > 1.2 || s.max[1] < 0.3) return;
    solids.push({ id: `${plan.id}-slab-${i}`, height: s.max[1], tall: s.max[1] > 1.6 && s.surface !== "glass", rect: { minX: s.min[0], maxX: s.max[0], minZ: s.min[2], maxZ: s.max[2] } });
  });
  return solids;
}

const worlds = new WeakMap<InteriorPlan, CollisionWorld>();

/** The collision world of a room as it is furnished now: the same kind the city has, so the player and the camera need no other rules. */
export const interiorWorld = (id: InteriorId): CollisionWorld => worldOf(planOf(id));
export function worldOf(plan: InteriorPlan): CollisionWorld {
  const known = worlds.get(plan);
  if (known) return known;
  const { id } = plan;
  const [cx, cz] = siteOf(id).center;
  const [hw, hd] = [plan.width / 2, plan.depth / 2];
  const wall = (name: string, minX: number, maxX: number, minZ: number, maxZ: number): Collider => ({
    kind: "box", id: `${id}-wall-${name}`, minX: cx + minX, maxX: cx + maxX, minZ: cz + minZ, maxZ: cz + maxZ, height: FLOOR_Y + plan.height + 2,
  });
  // Windows and the door count as wall: nobody walks or looks out of the room by accident.
  const colliders: Collider[] = [
    wall("south", -hw - 3, hw + 3, hd, hd + 3),
    wall("north", -hw - 3, hw + 3, -hd - 3, -hd),
    wall("east", hw, hw + 3, -hd - 3, hd + 3),
    wall("west", -hw - 3, -hw, -hd - 3, hd + 3),
  ];
  for (const solid of roomSolids(plan)) {
    const common = { id: solid.id, height: FLOOR_Y + solid.height, seeThrough: !solid.tall };
    if ("rect" in solid) {
      const { minX, maxX, minZ, maxZ } = solid.rect;
      colliders.push({ kind: "box", ...common, minX: cx + minX, maxX: cx + maxX, minZ: cz + minZ, maxZ: cz + maxZ });
    } else colliders.push({ kind: "cylinder", ...common, x: cx + solid.x, z: cz + solid.z, radius: solid.radius });
  }
  const world: CollisionWorld = {
    colliders,
    walkables: [{ x: cx, z: cz, radius: Math.hypot(hw, hd) + 1, height: FLOOR_Y }],
    bounds: { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd },
    indoor: { ceiling: FLOOR_Y + plan.height, cameraReach: CAMERA_REACH },
  };
  worlds.set(plan, world);
  return world;
}

/** True inside the room's walls (world coordinates). */
export function isInRoom(id: InteriorId, x: number, z: number): boolean {
  const { bounds } = interiorWorld(id);
  return x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ;
}

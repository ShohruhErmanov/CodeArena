import type { BoxCollider, Collider, CollisionWorld, WalkableRect } from "@/features/character/physics/collision";
import type { CompanyInterior } from "../data/companies";
import { FOOTPRINTS } from "../data/footprints";
import type { DoorSpec, FloorSpec, InteriorLayout, ItemSpec, ObjectSpec, Point, RectSpec, RoomSpec, StaffSpec, WallSpec } from "../types";

import { wanderersOf } from "./wanderers";

/** Doorway in a glass wall and the leaf that closes it (scripts/blender/company_interior.py, office_kit.py). */
export const DOORWAY = { width: 1, height: 2.2 } as const;
const WALL = 0.1;
/** Between the edge of a floor and the inner face of the outer wall. */
const EDGE = 0.07;
const OUTER_WALL = 0.4;

/** Furniture lower than this never blocks the camera, which looks over it. */
const CAMERA_HEIGHT = 1.45;

export interface PlannedDoor {
  spec: DoorSpec;
  floor: FloorSpec;
  /** Hinge, in the building frame. */
  hinge: Point;
  /** Rotation about y that points the leaf along the wall from its hinge when shut. */
  closedYaw: number;
  /** Middle of the doorway. */
  middle: Point;
  alongX: boolean;
  /** Blocks the doorway while shut; replaced by the open leaf. */
  collider: BoxCollider;
}

export interface PlannedLiftDoor {
  floor: FloorSpec;
  collider: BoxCollider;
}

/** Everything the app needs to know about one interior. Positions are in the building frame unless they say otherwise. */
export interface InteriorPlan {
  company: CompanyInterior;
  layout: InteriorLayout;
  /** Middle of the building in the world. */
  origin: Point;
  /** What the player walks in while inside, in world coordinates. */
  world: CollisionWorld;
  doors: PlannedDoor[];
  liftDoors: PlannedLiftDoor[];
  /** The glass front with the entrance in it. */
  facade: BoxCollider;
  /** Floor of the lift cab; its height follows the cab. Null in a building without a lift. */
  liftFloor: WalkableRect | null;
}

type Rect = RectSpec;

/** What is left of a rectangle after cutting holes, as rectangles. */
export function cutRect(rect: Rect, holes: readonly Rect[]): Rect[] {
  let parts: Rect[] = [rect];
  for (const [hx0, hz0, hx1, hz1] of holes) {
    parts = parts.flatMap((part): Rect[] => {
      const [x0, z0, x1, z1] = part;
      if (hx1 <= x0 || hx0 >= x1 || hz1 <= z0 || hz0 >= z1) return [part];
      const a = Math.max(z0, hz0);
      const b = Math.min(z1, hz1);
      const pieces: Rect[] = [
        [x0, z0, x1, a],
        [x0, b, x1, z1],
        [x0, a, Math.max(x0, hx0), b],
        [Math.min(x1, hx1), a, x1, b],
      ];
      return pieces.filter(([px0, pz0, px1, pz1]) => px1 - px0 > 1e-6 && pz1 - pz0 > 1e-6);
    });
  }
  return parts;
}

export function floorOf(layout: InteriorLayout, id: string): FloorSpec {
  const floor = layout.floors.find((f) => f.id === id);
  if (!floor) throw new Error(`${layout.buildingId}: no floor ${id}`);
  return floor;
}

/** The storey somebody stands on; on the stairs, the one below. */
export function floorAtHeight(layout: InteriorLayout, y: number): FloorSpec {
  let found = layout.floors[0]!;
  for (const floor of layout.floors) if (floor.y <= y + 0.45) found = floor;
  return found;
}

export function roomAt(layout: InteriorLayout, floor: string, x: number, z: number): RoomSpec | null {
  return layout.rooms.find((r) => r.floor === floor && x >= r.rect[0] && x <= r.rect[2] && z >= r.rect[1] && z <= r.rect[3]) ?? null;
}

export const stairHole = ({ stairs }: InteriorLayout): Rect | null => stairs ? [stairs.x[0], stairs.z[0], stairs.x[2], stairs.z[2]] : null;
/** The shaft up to the doors; the south wall of the shaft stands at frontZ. */
export const liftHole = ({ lift }: InteriorLayout): Rect | null => lift ? [lift.center[0] - 1.03, lift.back, lift.center[0] + 1.01, lift.frontZ] : null;

/** The rectangle around a floor plan. */
export function floorRect({ half, rect, round }: FloorSpec): Rect {
  const r = half ?? round;
  if (rect) return rect;
  if (r === undefined) throw new Error("A floor needs a half, a rect or a round");
  return [-r, -r, r, r];
}

/** Openings in floor `i`, which are also those in the ceiling below it. The lift stands in its opening on the ground floor too. */
export function openingsOf(layout: InteriorLayout, i: number): Rect[] {
  const floor = layout.floors[i];
  if (!floor) return [];
  const stairs = layout.stairs?.flights.some((f) => f.to === floor.id) ? stairHole(layout) : null;
  const lift = liftHole(layout);
  return [...(stairs ? [stairs] : []), ...(lift ? [lift] : []), ...(floor.voids ?? [])];
}

export const inRect = ([x0, z0, x1, z1]: Rect, x: number, z: number, margin = 0) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin;

function wallSpan(wall: WallSpec): { alongX: boolean; a: number; b: number; c: number } {
  const alongX = wall.from[1] === wall.to[1];
  return alongX ? { alongX, a: wall.from[0], b: wall.to[0], c: wall.from[1] } : { alongX, a: wall.from[1], b: wall.to[1], c: wall.from[0] };
}

function wallHeights(layout: InteriorLayout, wall: WallSpec): readonly [number, number] {
  if (wall.y) return wall.y;
  const floor = floorOf(layout, wall.floor!);
  return [floor.y, wall.kind === "rail" ? floor.y + 1.05 : floor.ceiling];
}

export function planInterior(company: CompanyInterior, origin: Point): InteriorPlan {
  const { layout } = company;
  const [ox, oz] = origin;
  const colliders: Collider[] = [];
  const surfaces: WalkableRect[] = [];
  const box = (id: string, [x0, z0, x1, z1]: Rect, minY: number, height: number, more: Partial<BoxCollider> = {}): BoxCollider => {
    const collider: BoxCollider = { kind: "box", id: `${company.id}:${id}`, minX: x0 + ox, maxX: x1 + ox, minZ: z0 + oz, maxZ: z1 + oz, minY, height, ...more };
    colliders.push(collider);
    return collider;
  };
  const surface = ([x0, z0, x1, z1]: Rect, height: number, slope?: WalkableRect["slope"]): WalkableRect => {
    const s: WalkableRect = { minX: x0 + ox, maxX: x1 + ox, minZ: z0 + oz, maxZ: z1 + oz, height, ...(slope && { slope }) };
    surfaces.push(s);
    return s;
  };
  const grow = ([x0, z0, x1, z1]: Rect, by: number): Rect => [x0 - by, z0 - by, x1 + by, z1 + by];

  // Outer walls, storey by storey: a building may step back as it rises.
  const { floors, stairs, lift, entrance } = layout;
  const top = floors[floors.length - 1]!;
  const walls = (id: string, [x0, z0, x1, z1]: Rect, y0: number, y1: number, north = true): BoxCollider => {
    const t = OUTER_WALL;
    if (north) box(`${id}-north`, [x0 - t, z0 - t, x1 + t, z0], y0, y1);
    box(`${id}-west`, [x0 - t, z0, x0, z1], y0, y1);
    box(`${id}-east`, [x1, z0, x1 + t, z1], y0, y1);
    return box(`${id}-south`, [x0 - t, z1, x1 + t, z1 + t], y0, y1);
  };
  let facade: BoxCollider | undefined;
  floors.forEach((floor, i) => {
    const y0 = i === 0 ? 0 : floor.y - 0.05;
    const y1 = floors[i + 1] ? floors[i + 1]!.y - 0.05 : floor.ceiling + 0.5;
    if (floor.round === undefined) {
      const south = walls(floor.id, grow(floorRect(floor), EDGE), y0, y1);
      facade ??= south;
      return;
    }
    // A round wall out of short blocks, open towards the porch.
    const n = 96;
    const r = floor.round + 0.18;
    for (let k = 0; k < n; k += 1) {
      const angles = [k, k + 1].map((j) => (j / n) * Math.PI * 2);
      const xs = angles.map((a) => Math.sin(a) * r);
      const zs = angles.map((a) => Math.cos(a) * r);
      const [cx, cz] = [(xs[0]! + xs[1]!) / 2, (zs[0]! + zs[1]!) / 2];
      if (floor.porch && cz > 0 && Math.abs(cx) < floor.porch[2] - 0.2) continue;
      box(`${floor.id}-ring-${k}`, [Math.min(...xs) - 0.05, Math.min(...zs) - 0.05, Math.max(...xs) + 0.05, Math.max(...zs) + 0.05], y0, y1);
    }
    if (floor.porch) facade ??= walls(`${floor.id}-porch`, grow(floor.porch, EDGE), y0, y1, false);
  });

  // Floors, and the slabs between them, which only the camera meets.
  for (const { rect, y } of layout.apron) surface(rect, y);
  surface([-entrance.width / 2, entrance.z - 0.1, entrance.width / 2, entrance.z + 0.5], floors[0]!.y);
  floors.forEach((floor, i) => {
    const shaft = liftHole(layout);
    const open = i === 0 ? (shaft ? [shaft] : []) : openingsOf(layout, i);
    cutRect(grow(floorRect(floor), 0.1), open).forEach((r) => surface(r, floor.y));
    if (floor.porch) surface(grow(floor.porch, 0.1), floor.y);
    const above = floors[i + 1];
    // Under a floor that is set far above (a lift to the top of a tower) the slab stays a slab.
    const y1 = above ? Math.min(above.y - 0.02, floor.ceiling + 2) : floor.ceiling + 0.4;
    cutRect(grow(floorRect(floor), 0.3), openingsOf(layout, i + 1)).forEach((r, k) => box(`ceiling-${floor.id}-${k}`, r, floor.ceiling, y1, { passable: true }));
  });
  for (const { id, floor, rect, height } of layout.platforms ?? []) {
    const { y } = floorOf(layout, floor);
    surface(rect, y + height);
    box(id, rect, y, y + height - 0.01, { seeThrough: true });
  }
  layout.columns?.forEach(({ floor, at: [x, z], size }, i) => {
    const { y, ceiling } = floorOf(layout, floor);
    const h = size / 2;
    box(`column-${i}`, [x - h, z - h, x + h, z + h], y, ceiling, { seeThrough: size < 0.4 });
  });

  // Stairs: ramps through the middle of the steps, up the west side to the landing and back along the east side.
  const [west, spine, east] = stairs?.x ?? [0, 0, 0];
  const [back, landing, start] = stairs?.z ?? [0, 0, 0];
  for (const flight of stairs?.flights ?? []) {
    const y0 = floorOf(layout, flight.from).y;
    const y1 = floorOf(layout, flight.to).y;
    const half = (y0 + y1) / 2;
    const rise = (half - y0) / flight.steps;
    surface([west - 0.1, landing, spine, start], half, { atMinZ: half + rise / 2, atMaxZ: y0 + rise / 2 });
    surface([west - 0.1, back - 0.1, east + 0.1, landing], half);
    surface([spine, landing, east + 0.1, start], y1, { atMinZ: half + rise / 2, atMaxZ: y1 + rise / 2 });
  }

  // Walls, with openings for their doors.
  const doors: PlannedDoor[] = [];
  for (const wall of layout.walls) {
    const { alongX, a, b, c } = wallSpan(wall);
    const [y0, y1] = wallHeights(layout, wall);
    const seeThrough = wall.kind === "glass" || wall.kind === "rail";
    const rect = (u0: number, u1: number): Rect => (alongX ? [u0, c - WALL / 2, u1, c + WALL / 2] : [c - WALL / 2, u0, c + WALL / 2, u1]);
    let u = a;
    for (const spec of layout.doors.filter((d) => d.wall === wall.id).sort((p, q) => p.at - q.at)) {
      const from = spec.at - DOORWAY.width / 2;
      box(`${wall.id}-before-${spec.id}`, rect(u, from), y0, y1, { seeThrough });
      u = from + DOORWAY.width;
      const hinge = spec.at + spec.hinge * (DOORWAY.width / 2 - 0.01);
      doors.push({
        spec,
        floor: floorOf(layout, wall.floor!),
        hinge: alongX ? [hinge, c] : [c, hinge],
        // The leaf reaches along +x at yaw 0; towards +z at -90 degrees.
        closedYaw: (alongX ? 0 : -Math.PI / 2) + (spec.hinge === 1 ? Math.PI : 0),
        middle: alongX ? [spec.at, c] : [c, spec.at],
        alongX,
        collider: box(spec.id, rect(from, u), y0, y0 + DOORWAY.height, { seeThrough: true }),
      });
    }
    box(wall.id, rect(u, b), y0, y1, { seeThrough });
  }

  // Lift shaft: glass sides beside the cab, jambs beside the doors, one door per storey.
  let liftDoors: PlannedLiftDoor[] = [];
  let liftFloor: WalkableRect | null = null;
  const shaft = liftHole(layout);
  if (lift && shaft) {
    const [lx, lz] = lift.center;
    const [cabW, cabD] = lift.cab;
    const [x0, z0, x1] = shaft;
    const y1 = top.ceiling;
    const [doorZ0, doorZ1] = [lift.frontZ - 0.04, lift.frontZ + 0.04];
    box("shaft-west", [x0, z0, lx - cabW / 2 + 0.04, lift.frontZ - 0.1], 0, y1, { seeThrough: true });
    box("shaft-east-side", [lx + cabW / 2 - 0.04, z0, x1, lift.frontZ - 0.1], 0, y1, { seeThrough: true });
    box("shaft-back", [x0, z0, x1, lz - cabD / 2 + 0.05], 0, y1, { seeThrough: true });
    box("jamb-west", [x0, doorZ0, lx - lift.door / 2, doorZ1], 0, y1, { seeThrough: true });
    box("jamb-east", [lx + lift.door / 2, doorZ0, x1, doorZ1], 0, y1, { seeThrough: true });
    liftDoors = floors.map((floor) => ({
      floor,
      collider: box(`lift-door-${floor.id}`, [lx - lift.door / 2, doorZ0, lx + lift.door / 2, doorZ1], floor.y - 0.2, floor.y + 2.4, { seeThrough: true }),
    }));
    liftFloor = surface(shaft, floors[0]!.y);
  }

  for (const item of layout.items) {
    const collider = itemCollider(item, floorOf(layout, item.floor), company.id, origin);
    if (collider) colliders.push(collider);
  }
  const wanderers = wanderersOf(layout);
  for (const person of layout.staff) {
    // The chair is in the way already; and whoever walks about is not always there.
    if (person.pose === "sit" || wanderers.has(person.id)) continue;
    const { y } = floorOf(layout, person.floor);
    colliders.push({ kind: "cylinder", id: `${company.id}:${person.id}`, x: person.at[0] + ox, z: person.at[1] + oz, radius: 0.25, minY: y, height: y + 1.75, seeThrough: true });
  }

  const reach = Math.max(...[...floors.map(floorRect), ...layout.apron.map((a) => a.rect)].flat().map(Math.abs)) + 1.5;
  const world: CollisionWorld = { colliders, walkables: [], surfaces, bounds: { minX: ox - reach, maxX: ox + reach, minZ: oz - reach, maxZ: oz + reach } };
  if (!facade) throw new Error(`${company.id}: the ground floor has no front`);
  return { company, layout, origin, world, doors, liftDoors, liftFloor, facade };
}

function itemCollider(item: ItemSpec, floor: FloorSpec, company: string, [ox, oz]: Point): Collider | null {
  const footprint = FOOTPRINTS[item.piece];
  if (!footprint) return null;
  const minY = floor.y + (item.y ?? 0);
  const x = item.at[0] + ox;
  const z = item.at[1] + oz;
  const id = `${company}:${item.id}`;
  if ("round" in footprint) {
    const [radius, h] = footprint.round;
    return { kind: "cylinder", id, x, z, radius, minY, height: minY + h, seeThrough: h < CAMERA_HEIGHT };
  }
  const [w, d, h] = footprint.box;
  const a = ((item.rot ?? 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const hx = (w * c + d * s) / 2;
  const hz = (w * s + d * c) / 2;
  return { kind: "box", id, minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, minY, height: minY + h, seeThrough: h < CAMERA_HEIGHT };
}

export type { ObjectSpec, StaffSpec };

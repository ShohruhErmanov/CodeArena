import type { BoxCollider, Collider, CollisionWorld, WalkableRect } from "@/features/character/physics/collision";
import type { CompanyInterior } from "../data/companies";
import type { DoorSpec, FloorSpec, InteriorLayout, ItemSpec, ObjectSpec, Point, RoomSpec, StaffSpec, WallSpec } from "../types";

/** Doorway in a glass wall and the leaf that closes it (scripts/blender/company_interior.py, office_kit.py). */
export const DOORWAY = { width: 1, height: 2.2 } as const;
const WALL = 0.1;
const PERIMETER = 6.85;
const TOWER_PERIMETER = 7.25;
/** Height of the stone base the building stands on, and of the threshold on it. */
const BASE = 0.3;

/**
 * Space furniture takes: width, depth, height of a box, or radius and height of a cylinder. Pieces that are missing
 * here hang, lie flat or stand on other pieces, and block nobody.
 */
const FOOTPRINTS: Record<string, { box: readonly [number, number, number] } | { round: readonly [number, number] }> = {
  "reception-desk": { box: [3.5, 1, 1.11] },
  "info-kiosk": { box: [0.72, 0.42, 1.5] },
  sofa: { box: [2.2, 0.9, 0.8] },
  armchair: { round: [0.4, 0.8] },
  "coffee-table": { box: [1.1, 0.6, 0.4] },
  "plant-tall": { round: [0.25, 1.2] },
  "planter-box": { box: [1.6, 0.36, 0.95] },
  kitchenette: { box: [2.42, 0.66, 2.2] },
  "cafe-table": { round: [0.36, 0.77] },
  "cafe-chair": { round: [0.22, 0.8] },
  "server-rack": { box: [0.6, 1.05, 2.08] },
  "cooling-unit": { box: [1.3, 0.74, 2.6] },
  "ops-console": { box: [1.5, 0.7, 1.35] },
  workstation: { box: [1.6, 0.8, 1.2] },
  "task-chair": { round: [0.27, 1.05] },
  "executive-chair": { round: [0.3, 1.2] },
  "meeting-chair": { round: [0.26, 0.85] },
  whiteboard: { box: [1.7, 0.3, 1.9] },
  credenza: { box: [1.64, 0.45, 0.74] },
  bookshelf: { box: [1.2, 0.34, 2.1] },
  "meeting-table": { box: [2.6, 1.2, 0.8] },
  "board-table": { box: [3.6, 1.35, 0.8] },
  "executive-desk": { box: [2.1, 0.92, 1.1] },
  "award-shelf": { box: [1.6, 0.34, 1.3] },
};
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
  /** Floor of the lift cab; its height follows the cab. */
  liftFloor: WalkableRect;
}

type Rect = readonly [minX: number, minZ: number, maxX: number, maxZ: number];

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

export const stairHole = ({ stairs: { x, z } }: InteriorLayout): Rect => [x[0], z[0], x[2], z[2]];
/** The shaft up to the doors; the south wall of the shaft stands at frontZ. */
export const liftHole = ({ lift }: InteriorLayout): Rect => [lift.center[0] - 1.03, -PERIMETER, lift.center[0] + 1.01, lift.frontZ];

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
  const slab = (id: string, holes: readonly Rect[], half: number, y0: number, y1: number) =>
    cutRect([-half, -half, half, half], holes).forEach((r, i) => box(`${id}-${i}`, r, y0, y1, { passable: true }));

  // Outer walls: the podium up to the tower, then the smaller step of the tower.
  const { floors, stairs, lift } = layout;
  const top = floors[floors.length - 1]!;
  const fronts: BoxCollider[] = [];
  for (const [name, p, y0, y1] of [["podium", PERIMETER, 0, top.y - 0.05], ["tower", TOWER_PERIMETER, top.y - 0.05, top.ceiling + 0.5]] as const) {
    const t = 0.4;
    fronts.push(box(`${name}-south`, [-p - t, p, p + t, p + t], y0, y1));
    box(`${name}-north`, [-p - t, -p - t, p + t, -p], y0, y1);
    box(`${name}-west`, [-p - t, -p, -p, p], y0, y1);
    box(`${name}-east`, [p, -p, p + t, p], y0, y1);
  }

  // Floors, and the slabs between them, which only the camera meets.
  const holes = [stairHole(layout), liftHole(layout)];
  surface([-8, PERIMETER, 8, 8], BASE);
  surface([-layout.entrance.width / 2, PERIMETER, layout.entrance.width / 2, 7.4], floors[0]!.y);
  floors.forEach((floor, i) => {
    const open = i === 0 ? [liftHole(layout)] : holes;
    cutRect([-floor.half - 0.1, -floor.half - 0.1, floor.half + 0.1, floor.half + 0.1], open).forEach((r) => surface(r, floor.y));
    const above = floors[i + 1];
    slab(`ceiling-${floor.id}`, above ? holes : [], floor.half + 0.3, floor.ceiling, above ? above.y - 0.02 : floor.ceiling + 0.4);
  });

  // Stairs: ramps through the middle of the steps, up the west side to the landing and back along the east side.
  const [west, spine, east] = stairs.x;
  const [back, landing, start] = stairs.z;
  for (const flight of stairs.flights) {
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
  const [lx, lz] = lift.center;
  const [cabW, cabD] = lift.cab;
  const [x0, , x1] = liftHole(layout);
  const y1 = top.ceiling;
  const front: Rect = [0, lift.frontZ - 0.04, 0, lift.frontZ + 0.04];
  box("shaft-west", [x0, -PERIMETER, lx - cabW / 2 + 0.04, lift.frontZ - 0.1], 0, y1, { seeThrough: true });
  box("shaft-east-side", [lx + cabW / 2 - 0.04, -PERIMETER, x1, lift.frontZ - 0.1], 0, y1, { seeThrough: true });
  box("shaft-back", [x0, -PERIMETER, x1, lz - cabD / 2 + 0.05], 0, y1, { seeThrough: true });
  box("jamb-west", [x0, front[1], lx - lift.door / 2, front[3]], 0, y1, { seeThrough: true });
  box("jamb-east", [lx + lift.door / 2, front[1], x1, front[3]], 0, y1, { seeThrough: true });
  const liftDoors = floors.map((floor) => ({
    floor,
    collider: box(`lift-door-${floor.id}`, [lx - lift.door / 2, front[1], lx + lift.door / 2, front[3]], floor.y - 0.2, floor.y + 2.4, { seeThrough: true }),
  }));
  const liftFloor = surface(liftHole(layout), floors[0]!.y);

  for (const item of layout.items) {
    const collider = itemCollider(item, floorOf(layout, item.floor), company.id, origin);
    if (collider) colliders.push(collider);
  }
  for (const person of layout.staff) {
    if (person.pose === "sit") continue; // the chair is in the way already
    const { y } = floorOf(layout, person.floor);
    colliders.push({ kind: "cylinder", id: `${company.id}:${person.id}`, x: person.at[0] + ox, z: person.at[1] + oz, radius: 0.25, minY: y, height: y + 1.75, seeThrough: true });
  }

  const reach = 9.5;
  const world: CollisionWorld = { colliders, walkables: [], surfaces, bounds: { minX: ox - reach, maxX: ox + reach, minZ: oz - reach, maxZ: oz + reach } };
  return { company, layout, origin, world, doors, liftDoors, liftFloor, facade: fronts[0]! };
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

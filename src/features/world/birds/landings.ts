import { collidersIn, groundHeightAt, type Collider, type CollisionWorld } from "@/features/character/physics/collision";
import { randomBetween } from "@/three/utils/random";
import type { SeasonPiece, Spot } from "../climate/seasonal/layout";
import type { QualityProfile } from "../config/quality";
import { surfaceAt } from "../config/streets";
import { cityBlocksFor, CITY_PROPS, SEASONAL, surfaceLiftAt } from "../config/worldLayout";
import { sizeOf, type DecorPiece } from "../openworld/decor";
import { keepsClear } from "../openworld/dealerships/lots";
import { openLayout } from "../openworld/layout";
import { LAKES, PERIMETER, RIVER, riverHalf, riverX, shoreFactor, VEHICLE_BRIDGES, type Lake } from "../openworld/plan";
import { carveAt, inOldCity, lakeLevel, outside, surfaceKindAt, waterAt } from "../openworld/terrain";
import PERCHES from "./perches.json";

/** branch: wood of a tree. crown: on top of its leaves. roof: a parapet. rail: the handrail of a bridge. */
export type LandingKind = "branch" | "crown" | "roof" | "rail" | "ground" | "water";

/** Somewhere a bird can put its feet. */
export interface Landing {
  id: string;
  kind: LandingKind;
  x: number;
  y: number;
  z: number;
  /** One digit per sixteenth of a turn, starting at the heading `yaw`: which of CLIMBS is free that way, "-" for none. */
  ways: string;
  yaw: number;
  /** Metres from here that are known to be free along a way. */
  free: number;
  /** Height above the foot of a tree that bends with the wind, metres of the model; 0 for what stands still. */
  bends: number;
  /** The tree it belongs to: what was looked at when its ways out were found. */
  tree?: { x: number; z: number };
  /** Trees that look different in every season: what must stand here for the perch to exist. */
  only?: { spot: Spot; piece: SeasonPiece };
}

/** Climbs of the ways in perches.json, radians (scripts/assets/build-perches.mjs). */
export const CLIMBS = [0, 0.35, 0.8] as const;
const WAY = 3.6;
const ALL_WAYS = "1".repeat(16);
/** Out over the street in front of a parapet, never back across the roof. */
const OUTWARDS = `000${"-".repeat(11)}00`;

type PerchPiece = keyof typeof PERCHES;
type Perch = readonly [number, number, number, number, string];
const isPerchPiece = (piece: string): piece is PerchPiece => piece in PERCHES;

/** Where a tree stands. */
type Standing = Pick<Spot, "x" | "y" | "z" | "yaw" | "scale">;

/** The crown of a tree as an upright cylinder. */
interface Crown {
  x: number;
  z: number;
  radius: number;
  top: number;
}
/** Half-width and height of the crowns of the city's own trees, metres. */
const KIT_CROWNS: Partial<Record<string, readonly [number, number]>> = { Street_Tree: [2, 6], Tree_Lite: [1.9, 6], Plaza_Tree: [2.6, 6.4], birch: [1.7, 6.5] };

const CELL = 32;
const cellOf = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
class Grid<T extends { x: number; z: number }> {
  private readonly cells = new Map<number, T[]>();
  add(item: T): void {
    const cell = cellOf(item.x, item.z);
    const list = this.cells.get(cell);
    if (list) list.push(item);
    else this.cells.set(cell, [item]);
  }
  visit(x: number, z: number, reach: number, look: (item: T) => void): void {
    for (let cx = Math.floor((x - reach) / CELL); cx <= Math.floor((x + reach) / CELL); cx += 1) {
      for (let cz = Math.floor((z - reach) / CELL); cz <= Math.floor((z + reach) / CELL); cz += 1) for (const item of this.cells.get(cx * 4096 + cz) ?? []) look(item);
    }
  }
}

function edgeDistance(c: Collider, x: number, z: number): number {
  if (c.kind === "cylinder") return Math.hypot(x - c.x, z - c.z) - c.radius;
  if (c.kind === "box") return Math.hypot(Math.max(c.minX - x, 0, x - c.maxX), Math.max(c.minZ - z, 0, z - c.maxZ));
  const [ux, uz] = [c.bx - c.ax, c.bz - c.az];
  const t = Math.max(0, Math.min(1, ((x - c.ax) * ux + (z - c.az) * uz) / (ux * ux + uz * uz || 1)));
  return Math.hypot(x - c.ax - ux * t, z - c.az - uz * t) - c.radius;
}

/** Cars move and frighten birds away by themselves; the end of the world is a wall for walkers only. */
const isObstacle = (c: Collider) => !(c.kind === "cylinder" && c.moves) && !c.id.startsWith("open-perimeter") && !c.id.startsWith("open-shore");

const BRIDGE = VEHICLE_BRIDGES[0];
/** Pylons and cables of the great bridge. */
const CABLES = { minX: BRIDGE.x - 48, maxX: BRIDGE.x + 48, half: 10, top: 29 } as const;

/** Everything a bird has to know of the world: what it can sit on, and what it would fly into. */
export interface BirdWorld {
  /** Perches in trees, on roofs and on railings. */
  readonly perches: readonly Landing[];
  visitPerches(x: number, z: number, reach: number, look: (landing: Landing) => void): void;
  /** Ground, paving, bridge deck or water under a point. */
  groundAt(x: number, z: number): number;
  /** Top of the highest thing within `room` metres, whatever stands on the ground; -Infinity over open land. */
  topAt(x: number, z: number, room: number): number;
  /** The same for walls and trunks alone, without those of one tree. */
  solidTopAt(x: number, z: number, room: number, own: { x: number; z: number }): number;
}

export function createBirdWorld(world: CollisionWorld, { tier, cityBlockCount }: Pick<QualityProfile, "tier" | "cityBlockCount">): BirdWorld {
  const perches: Landing[] = [];
  const grid = new Grid<Landing>();
  const crowns = new Grid<Crown>();
  const add = (landing: Omit<Landing, "id">) => {
    // The forests beyond the end of the world are scenery.
    if (outside(PERIMETER, landing.x, landing.z) > 25) return;
    const own = { ...landing, id: `${landing.kind}-${perches.length}` };
    perches.push(own);
    grid.add(own);
  };
  const tree = ({ x, y, z, yaw, scale }: Standing, piece: string, bends: "all" | "leaves", crown: readonly [number, number], only?: Landing["only"]) => {
    crowns.add({ x, z, radius: crown[0] * scale, top: y + crown[1] * scale });
    if (!isPerchPiece(piece)) return;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    for (const [px, py, pz, leaf, ways] of PERCHES[piece] as unknown as Perch[]) {
      add({
        kind: leaf ? "crown" : "branch", x: x + (px * cos + pz * sin) * scale, y: y + py * scale, z: z + (pz * cos - px * sin) * scale,
        ways, yaw, free: WAY * scale, bends: bends === "all" || leaf ? py : 0, tree: { x, z }, only,
      });
    }
  };

  const { plants, props, forest, seasonal, blocks, railings, decor } = openLayout();
  for (const p of [...plants, ...decor.items]) {
    if (!p.piece.startsWith("tree-")) continue;
    const [w, h, d] = sizeOf(p.piece as DecorPiece);
    tree(p, p.piece, "all", [Math.max(w, d) / 2, h]);
  }
  for (const p of [...CITY_PROPS, ...props, ...forest]) {
    const crown = KIT_CROWNS[p.piece];
    if (crown && typeof p.scale === "number") tree({ ...p, scale: p.scale }, tier === "low" && p.piece === "Street_Tree" ? "Tree_Lite" : p.piece, "leaves", crown);
  }
  for (const spot of [...SEASONAL.trees, ...seasonal.trees]) {
    crowns.add({ x: spot.x, z: spot.z, radius: KIT_CROWNS.birch![0] * spot.scale, top: spot.y + KIT_CROWNS.birch![1] * spot.scale });
    for (const piece of ["birch-bare", "birch-snow"] as const) tree(spot, piece, "all", KIT_CROWNS.birch!, { spot, piece });
  }

  // Parapets of the flat roofs. Ready-made houses have pitched ones.
  const flat = [...cityBlocksFor(cityBlockCount).map((b) => ({ ...b, y: 0 })), ...blocks.filter((b) => !b.model)];
  for (const b of flat) {
    for (const [yaw, along, out] of [[0, b.width, b.depth], [Math.PI / 2, b.depth, b.width], [Math.PI, b.width, b.depth], [-Math.PI / 2, b.depth, b.width]] as const) {
      const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
      const edge = (out / 2) * 0.967;
      for (let t = -along / 2 + 1; t <= along / 2 - 1; t += 1.7) add({ kind: "roof", x: b.x + sin * edge + cos * t, y: b.y + b.height, z: b.z + cos * edge - sin * t, ways: OUTWARDS, yaw, free: WAY, bends: 0 });
    }
  }
  for (const { a, b, ya, yb } of railings) {
    // Both sides are open; along the rail there are its own posts.
    add({ kind: "rail", x: (a[0] + b[0]) / 2, y: (ya + yb) / 2 + 1.1, z: (a[1] + b[1]) / 2, ways: "111---11111---11", yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2, free: WAY, bends: 0 });
  }

  return {
    perches,
    visitPerches: (x, z, reach, look) => grid.visit(x, z, reach, look),
    groundAt: (x, z) => Math.max(groundHeightAt(world, x, z), surfaceLiftAt(x, z), inOldCity(x, z) ? -Infinity : (waterAt(x, z)?.level ?? -Infinity)),
    solidTopAt: (x, z, room, own) => {
      let top = -Infinity;
      for (const c of collidersIn(world, x - room, x + room, z - room, z + room)) {
        if (c.height <= top || !isObstacle(c) || (c.kind === "cylinder" && Math.hypot(c.x - own.x, c.z - own.z) < 0.1)) continue;
        if (edgeDistance(c, x, z) < room) top = c.height;
      }
      return top;
    },
    topAt: (x, z, room) => {
      let top = -Infinity;
      for (const c of collidersIn(world, x - room, x + room, z - room, z + room)) if (c.height > top && isObstacle(c) && edgeDistance(c, x, z) < room) top = c.height;
      crowns.visit(x, z, room + 7, (c) => {
        if (c.top > top && Math.hypot(x - c.x, z - c.z) < c.radius + room) top = c.top;
      });
      if (x > CABLES.minX - room && x < CABLES.maxX + room && Math.abs(z - BRIDGE.z) < CABLES.half + room) top = Math.max(top, CABLES.top);
      return top;
    },
  };
}

/** Radius of the plaza deck on which pigeons gather, and of the tower's surroundings where they do not. */
const PLAZA = { from: 15, to: 22 } as const;

/** Lawns, park paths, squares and the plaza; no roads, no plots of the dealers, nothing steep or built on. */
export function groundLanding(world: BirdWorld, x: number, z: number): Landing | null {
  if (outside(PERIMETER, x, z) > -8 || keepsClear(x, z, 2)) return null;
  if (inOldCity(x, z)) {
    const plaza = Math.hypot(x, z);
    if (surfaceAt(x, z) !== null && !(plaza > PLAZA.from && plaza < PLAZA.to)) return null;
  } else {
    const kind = surfaceKindAt(x, z);
    if ((kind !== null && kind !== "path") || carveAt(x, z) > 1) return null;
  }
  if (world.topAt(x, z, 0.8) > -Infinity) return null;
  const y = world.groundAt(x, z);
  for (const [dx, dz] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]] as const) if (Math.abs(world.groundAt(x + dx, z + dz) - y) > 0.25) return null;
  return { id: `ground-${x.toFixed(2)}:${z.toFixed(2)}`, kind: "ground", x, y, z, ways: ALL_WAYS, yaw: 0, free: 0, bends: 0 };
}

const onLake = (lake: Lake, random: () => number): readonly [number, number, number] => {
  const [angle, share] = [random() * Math.PI * 2, Math.sqrt(random()) * 0.68];
  const f = shoreFactor(lake, angle) * share;
  return [lake.x + Math.cos(angle) * lake.rx * f, lake.z + Math.sin(angle) * lake.rz * f, lakeLevel(lake)];
};
const onRiver = (z: number, near: number, random: () => number): readonly [number, number, number] => {
  const at = Math.max(-420, Math.min(420, z + randomBetween(random, -near, near)));
  return [riverX(at) + randomBetween(random, -0.6, 0.6) * riverHalf(at), at, RIVER.level];
};

/** Rests on open water: a lake, or the river. */
export function waterLanding(world: BirdWorld, x: number, z: number, near: number, random: () => number): Landing | null {
  const lake = LAKES[Math.floor(random() * (LAKES.length + 2))];
  const [px, pz, y] = lake ? onLake(lake, random) : onRiver(z, near, random);
  if (Math.hypot(px - x, pz - z) > near || world.topAt(px, pz, 1.6) > -Infinity || surfaceKindAt(px, pz) !== null) return null;
  return { id: `water-${px.toFixed(2)}:${pz.toFixed(2)}`, kind: "water", x: px, y, z: pz, ways: ALL_WAYS, yaw: 0, free: 0, bends: 0 };
}

/** A place on the grass just above the water's edge. */
export function shorePoint(random: () => number): readonly [number, number] {
  const lake = LAKES[Math.floor(random() * LAKES.length)]!;
  const angle = random() * Math.PI * 2;
  const f = shoreFactor(lake, angle) * randomBetween(random, 1.14, 1.3);
  return [lake.x + Math.cos(angle) * lake.rx * f, lake.z + Math.sin(angle) * lake.rz * f];
}

import { AVENUE, STREET_HEIGHTS } from "../config/streets";
import { lotAt } from "./dealerships/lots";
import {
  CITY_EDGE, HILLS, LAKE, LAKES, LIFT, PADS, PERIMETER, RIVER, ROAD_SIZE, ROADS, ROUNDABOUTS, SQUARES, riverHalf, riverX, shoreFactor,
  type Lake, type Point, type RoadSpec, type RoundedRect,
} from "./plan";

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Signed distance to a rounded rectangle: negative inside. */
export function outside({ minX, maxX, minZ, maxZ, radius }: RoundedRect, x: number, z: number): number {
  const qx = Math.abs(x - (minX + maxX) / 2) - (maxX - minX) / 2 + radius;
  const qz = Math.abs(z - (minZ + maxZ) / 2) - (maxZ - minZ) / 2 + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - radius;
}

function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x: number, z: number): number {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [smooth(0, 1, x - ix), smooth(0, 1, z - iz)];
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), u), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}

// ── Land ───────────────────────────────────────────────────────────────────────────────────────────

/** Distance from the river's centre line, measured across it. */
export function riverDistance(x: number, z: number): number {
  const slope = (riverX(z + 1) - riverX(z - 1)) / 2;
  return Math.abs(x - riverX(z)) / Math.hypot(1, slope);
}
/** 1 on a lake's shore ellipse, smaller on the water. */
export function lakeRatio(lake: Lake, x: number, z: number): number {
  const [dx, dz] = [(x - lake.x) / lake.rx, (z - lake.z) / lake.rz];
  return Math.hypot(dx, dz) / shoreFactor(lake, Math.atan2(dz, dx));
}

/** The largest `shoreFactor`: beyond `ratio` times this ellipse, lakeRatio is above `ratio` for certain, without the trigonometry. */
const SHORE_MOST = 1.14;
function beyondLake(lake: Lake, x: number, z: number, ratio: number): boolean {
  const [dx, dz] = [(x - lake.x) / lake.rx, (z - lake.z) / lake.rz];
  const far = ratio * SHORE_MOST + 1e-6;
  return dx * dx + dz * dz > far * far;
}

const CITY: RoundedRect = { minX: -CITY_EDGE, maxX: CITY_EDGE, minZ: -CITY_EDGE, maxZ: CITY_EDGE, radius: 20 };

const rolling = (x: number, z: number) => 4 * Math.sin(x / 131 + 1.3) * Math.sin(z / 143 + 0.7) + 1.2 * Math.sin(x / 83 - z / 97);

/** Metres over which the land meets the height of a level place. */
const PAD_EASE = 24;

const land = (x: number, z: number) => rolling(x, z) * smooth(50, 170, outside(CITY, x, z)) * smooth(38, 110, riverDistance(x, z));
const LAKE_LAND = LAKES.map((lake) => land(lake.x, lake.z));
const PAD_LAND = PADS.map((pad) => land(pad.x, pad.z));

/** The land before rivers and lakes were cut into it. Roads and bridges keep to this height. Zero in and around the old city. */
export function baseHeight(x: number, z: number): number {
  let height = land(x, z);
  for (let i = 0; i < LAKES.length; i += 1) {
    const lake = LAKES[i]!;
    if (beyondLake(lake, x, z, 2)) continue;
    const near = 1 - smooth(1.25, 2, lakeRatio(lake, x, z));
    if (near > 0) height = mix(height, LAKE_LAND[i]!, near);
  }
  for (let i = 0; i < PADS.length; i += 1) {
    const pad = PADS[i]!;
    const away = Math.hypot(Math.max(0, Math.abs(x - pad.x) - pad.hx), Math.max(0, Math.abs(z - pad.z) - pad.hz));
    if (away < PAD_EASE) height = mix(PAD_LAND[i]!, height, smooth(0, PAD_EASE, away));
  }
  for (const hill of HILLS) height += hill.height * (1 - smooth(0, hill.radius, Math.hypot(x - hill.x, z - hill.z)));
  const out = outside(PERIMETER, x, z);
  if (out > -26) {
    const ridge = 0.55 + 0.6 * noise(x / 95, z / 95) + 0.3 * noise(x / 33 + 9, z / 33);
    height += (16 * smooth(-26, 60, out) + 105 * smooth(-6, 210, out) * ridge) * smooth(34, 150, riverDistance(x, z));
  }
  return height;
}

export const lakeLevel = (lake: Lake) => baseHeight(lake.x, lake.z) - LAKE.below;

/** East and west of this strip the river and its banks never come (see `riverX` and `riverHalf` in plan.ts). */
const RIVER_STRIP = { minX: 225, maxX: 355 } as const;

/** How deep water has cut into the land here. */
export function carveAt(x: number, z: number): number {
  let depth = 0;
  if (x > RIVER_STRIP.minX && x < RIVER_STRIP.maxX) {
    const half = riverHalf(z);
    depth = RIVER.depth * (1 - smooth(half, half + RIVER.bank, riverDistance(x, z)));
  }
  for (const lake of LAKES) if (!beyondLake(lake, x, z, 1.2)) depth = Math.max(depth, LAKE.depth * (1 - smooth(0.8, 1.2, lakeRatio(lake, x, z))));
  return depth;
}

/** The bare ground, without roads. */
export const landHeight = (x: number, z: number) => baseHeight(x, z) - carveAt(x, z);

export interface Water {
  id: string;
  level: number;
}
/** The water whose surface covers this point, or null on dry land. */
export function waterAt(x: number, z: number): Water | null {
  const ground = landHeight(x, z);
  if (riverDistance(x, z) < riverHalf(z) + RIVER.bank && ground < RIVER.level) return { id: "river", level: RIVER.level };
  for (const lake of LAKES) if (lakeRatio(lake, x, z) < 1.2 && ground < lakeLevel(lake)) return { id: lake.id, level: lakeLevel(lake) };
  return null;
}

// ── Roads ──────────────────────────────────────────────────────────────────────────────────────────

export interface Segment {
  road: RoadSpec;
  a: Point;
  b: Point;
  /** Metres from the beginning of the road to `a`, and the length of this piece. */
  start: number;
  length: number;
}
export const roadLength = new Map<string, number>();
const CELL = 24;
const REACH = 12;
const key = (cx: number, cz: number) => cx * 4096 + cz;
export const SEGMENTS: readonly Segment[] = ROADS.flatMap((road) => {
  const points = road.closed ? [...road.points, road.points[0]!] : road.points;
  let start = 0;
  const list = points.slice(1).map((b, i) => {
    const a = points[i]!;
    const segment = { road, a, b, start, length: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    start += segment.length;
    return segment;
  });
  roadLength.set(road.id, start);
  return list.filter((s) => s.length > 1e-6);
});
const grid = new Map<number, Segment[]>();
for (const s of SEGMENTS) {
  const steps = Math.ceil(s.length / (CELL / 2));
  const cells = new Set<number>();
  for (let i = 0; i <= steps; i += 1) {
    const x = mix(s.a[0], s.b[0], i / steps);
    const z = mix(s.a[1], s.b[1], i / steps);
    for (const dx of [-REACH, 0, REACH]) for (const dz of [-REACH, 0, REACH]) cells.add(key(Math.floor((x + dx) / CELL), Math.floor((z + dz) / CELL)));
  }
  for (const cell of cells) grid.set(cell, [...(grid.get(cell) ?? []), s]);
}
const NONE: readonly Segment[] = [];

export interface OnRoad {
  road: RoadSpec;
  distance: number;
  /** Metres along the road. */
  along: number;
}
/** Every road whose centre line passes within 12 m. */
export function roadsAt(x: number, z: number): OnRoad[] {
  const found = new Map<string, OnRoad>();
  for (const s of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NONE) {
    const [ux, uz] = [(s.b[0] - s.a[0]) / s.length, (s.b[1] - s.a[1]) / s.length];
    const t = Math.max(0, Math.min(s.length, (x - s.a[0]) * ux + (z - s.a[1]) * uz));
    const distance = Math.hypot(x - s.a[0] - ux * t, z - s.a[1] - uz * t);
    const known = found.get(s.road.id);
    if (distance <= REACH && (!known || distance < known.distance)) found.set(s.road.id, { road: s.road, distance, along: s.start + t });
  }
  return [...found.values()];
}

/** Half-width of a road here: the avenues grow from the width they have in the old city. */
export function halfWidths(road: RoadSpec, x: number, z: number): { road: number; walk: number } {
  const size = ROAD_SIZE[road.kind];
  if (road.kind !== "main" || !road.id.endsWith("avenue")) return size;
  const t = smooth(CITY_EDGE, CITY_EDGE + 16, Math.max(Math.abs(x), Math.abs(z)));
  return { road: mix(AVENUE.road, size.road, t), walk: mix(AVENUE.walk, size.walk, t) };
}

export type OpenSurface = "road" | "walk" | "path";
interface SurfaceHit {
  surface: OpenSurface;
  height: number;
}

export const archAt = (road: RoadSpec, along: number) => (road.arch ?? 0) * Math.sin(Math.PI * clamp01(along / roadLength.get(road.id)!));

const CIRCLES = [...ROUNDABOUTS.map((r) => ({ ...r, reach: r.walk })), ...SQUARES.map((r) => ({ ...r, reach: r.radius }))];
const circleCells = new Set(CIRCLES.flatMap((c) => {
  const cells: number[] = [];
  for (let cx = Math.floor((c.x - c.reach) / CELL); cx <= Math.floor((c.x + c.reach) / CELL); cx += 1) {
    for (let cz = Math.floor((c.z - c.reach) / CELL); cz <= Math.floor((c.z + c.reach) / CELL); cz += 1) cells.push(key(cx, cz));
  }
  return cells;
}));

interface Kind {
  surface: OpenSurface;
  /** Height above the ground before (`base`) or after water cut into it. */
  lift: number;
  over: "base" | "land";
}
const WALK: Kind = { surface: "walk", lift: LIFT.walk, over: "base" };
const ROUND: Kind = { surface: "road", lift: LIFT.road, over: "base" };
const SQUARE: Kind = { surface: "path", lift: LIFT.path, over: "base" };

/** What covers a point outside the old city: roads before pavements before paths. */
function kindAt(x: number, z: number): Kind | null {
  const cell = key(Math.floor(x / CELL), Math.floor(z / CELL));
  const circles = circleCells.has(cell);
  if (!circles && !grid.has(cell)) return null;
  if (circles) {
    for (const r of ROUNDABOUTS) {
      const d = Math.hypot(x - r.x, z - r.z);
      if (d < r.island) return null;
      if (d < r.road) return ROUND;
    }
  }
  let best: Kind | null = null;
  for (const { road, distance, along } of roadsAt(x, z)) {
    if (road.kind === "path") {
      if (distance > ROAD_SIZE.path.walk || best?.surface === "walk") continue;
      // Of two paths the bridge is on top.
      if (road.arch) best = { surface: "path", lift: LIFT.path + archAt(road, along), over: "base" };
      else best ??= { surface: "path", lift: LIFT.path, over: "land" };
      continue;
    }
    const size = halfWidths(road, x, z);
    if (distance <= size.road) return { surface: "road", lift: mix(STREET_HEIGHTS.road, LIFT.road, smooth(CITY_EDGE, CITY_EDGE + 16, Math.max(Math.abs(x), Math.abs(z)))), over: "base" };
    if (distance <= size.walk) best = WALK;
  }
  if (circles) {
    if (ROUNDABOUTS.some((r) => Math.hypot(x - r.x, z - r.z) < r.walk)) return WALK;
    if (!best && SQUARES.some((s) => Math.hypot(x - s.x, z - s.z) < s.radius)) return SQUARE;
  }
  return best;
}

export const surfaceKindAt = (x: number, z: number): OpenSurface | null => kindAt(x, z)?.surface ?? null;

/** Paving under a point outside the old city, with the height of its top; bridges included. */
export function pavingAt(x: number, z: number): SurfaceHit | null {
  const kind = kindAt(x, z);
  return kind && { surface: kind.surface, height: (kind.over === "base" ? baseHeight(x, z) : landHeight(x, z)) + kind.lift };
}

export const inOldCity = (x: number, z: number) => Math.abs(x) <= CITY_EDGE && Math.abs(z) <= CITY_EDGE;

/**
 * Height of what carries the player or a car: ground, road or bridge. The old city is flat ground at 0 here, with its own
 * raised surfaces on top. A deck above `reach` belongs to someone standing on the bridge, not to who is below it.
 */
export function openGroundAt(x: number, z: number, reach = Infinity): number {
  if (inOldCity(x, z)) return 0;
  const paving = pavingAt(x, z);
  if (!paving && lotAt(x, z)) return baseHeight(x, z) + LIFT.path;
  return paving && paving.height <= reach ? paving.height : landHeight(x, z);
}

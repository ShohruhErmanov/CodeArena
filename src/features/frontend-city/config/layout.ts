// Relative imports: the asset tests (tsconfig.node.json, no "@/" alias) read this module too.
import { boxCollider, type SolidCollider } from "../../character/physics/collision";
import layout from "./frontend-city.layout.json";

/**
 * The FRONTEND learning city: one parent area with a neighborhood per Practice track.
 * Geometry comes from frontend-city.layout.json (shared with scripts/blender/frontend_city.py);
 * content (titles, challenges, states) comes from the Practice API at runtime.
 */
export type NeighborhoodId = "html" | "css" | "javascript";
export const NEIGHBORHOOD_IDS: readonly NeighborhoodId[] = ["html", "css", "javascript"];

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Neighborhood {
  id: NeighborhoodId;
  /** The Practice track this neighborhood shows (`lesson.track`). */
  track: "HTML" | "CSS" | "JAVASCRIPT";
  lane: Rect;
  /** x range of the lane with both rows of buildings. */
  band: { minX: number; maxX: number };
  arch: { x: number; z: number; yaw: number };
  /** Lesson numbers with a building here, in placement order. */
  lessons: readonly number[];
}

/** One lesson building. Its front (door, console) faces `front`. */
export interface LessonPlot {
  lesson: number;
  neighborhood: NeighborhoodId;
  x: number;
  z: number;
  yaw: number;
  /** Along the front, metres. */
  width: number;
  /** Front to back, metres. */
  depth: number;
  storeys: number;
  height: number;
  front: readonly [number, number];
  /** Along the front, from left to right as seen from the lane. */
  along: readonly [number, number];
  /** Middle of the challenge console in the forecourt. */
  console: readonly [number, number];
  /** Where the player stands to interact: the lane edge of the forecourt. */
  point: readonly [number, number];
}

function rect(value: { minX: number; maxX: number; minZ: number; maxZ: number }, where: string): Rect {
  const { minX, maxX, minZ, maxZ } = value;
  if (!(minX < maxX && minZ < maxZ)) throw new Error(`frontend-city.layout.json: ${where} is not a rectangle`);
  return { minX, maxX, minZ, maxZ };
}

function pair(value: readonly number[], where: string): readonly [number, number] {
  const [a, b] = value;
  if (value.length !== 2 || a === undefined || b === undefined) throw new Error(`frontend-city.layout.json: ${where} must be [x, z]`);
  return [a, b];
}

const TRACKS = { html: "HTML", css: "CSS", javascript: "JAVASCRIPT" } as const;

function neighborhoodId(value: string, where: string): NeighborhoodId {
  if (!(NEIGHBORHOOD_IDS as readonly string[]).includes(value)) throw new Error(`frontend-city.layout.json: ${where} has unknown neighborhood "${value}"`);
  return value as NeighborhoodId;
}

export const BUILDING = layout.building;
export const BEACON = layout.beacon;
export const FRONTEND_BOUNDS: Rect = rect(layout.bounds, "bounds");
export const FRONTEND_APPROACH: Rect = rect(layout.approach, "approach");
export const BOULEVARD: Rect = rect(layout.boulevard, "boulevard");
export const GATE = { x: pair(layout.gate.at, "gate.at")[0], z: pair(layout.gate.at, "gate.at")[1], yaw: layout.gate.yaw, width: layout.gate.width };
export const FRONTEND_STREAMING = { center: pair(layout.streaming.center, "streaming.center"), radius: layout.streaming.radius };

function neighborhoodsOf(): Record<NeighborhoodId, Neighborhood> {
  const found = new Map<NeighborhoodId, Neighborhood>();
  for (const n of layout.neighborhoods) {
    const id = neighborhoodId(n.id, "neighborhoods");
    if (n.track !== TRACKS[id]) throw new Error(`frontend-city.layout.json: ${id} must show track ${TRACKS[id]}`);
    const [x, z] = pair(n.arch.at, `${id}.arch.at`);
    found.set(id, { id, track: TRACKS[id], lane: rect(n.lane, `${id}.lane`), band: n.band, arch: { x, z, yaw: n.arch.yaw }, lessons: n.lessons });
  }
  const get = (id: NeighborhoodId) => {
    const n = found.get(id);
    if (!n) throw new Error(`frontend-city.layout.json: neighborhood ${id} is missing`);
    return n;
  };
  return { html: get("html"), css: get("css"), javascript: get("javascript") };
}

export const NEIGHBORHOODS: Readonly<Record<NeighborhoodId, Neighborhood>> = neighborhoodsOf();

function plotOf(p: (typeof layout.plots)[number]): LessonPlot {
  const [x, z] = pair(p.at, `plot ${p.lesson}.at`);
  const front = [Math.sin(p.yaw), Math.cos(p.yaw)] as const;
  // Seen from the lane, looking at the building: "along" runs to the viewer's right.
  const along = [-front[1], front[0]] as const;
  const toFront = BUILDING.depth / 2;
  const at = (out: number) => [x + front[0] * (toFront + out), z + front[1] * (toFront + out)] as const;
  return {
    lesson: p.lesson,
    neighborhood: neighborhoodId(p.neighborhood, `plot ${p.lesson}`),
    x,
    z,
    yaw: p.yaw,
    width: p.width,
    depth: BUILDING.depth,
    storeys: p.storeys,
    height: BUILDING.base + p.storeys * BUILDING.storey + BUILDING.roof,
    front,
    along,
    console: at(BEACON.setback),
    point: at(BUILDING.forecourt + 0.6),
  };
}

export const LESSON_PLOTS: readonly LessonPlot[] = layout.plots.map(plotOf);
export const PLOTS_BY_LESSON: ReadonlyMap<number, LessonPlot> = new Map(LESSON_PLOTS.map((p) => [p.lesson, p]));

/** The console holds up to this many challenge beacons; more challenges are listed in the panel only. */
export const MAX_BEACONS = 3;

/** Beacon positions on a plot's console for `count` challenges (at most MAX_BEACONS), left to right. */
export function beaconSlots(plot: LessonPlot, count: number): Array<readonly [number, number]> {
  const n = Math.max(0, Math.min(count, MAX_BEACONS));
  const spacing = BEACON.spacing * (plot.width < 6 ? 0.92 : 1);
  return Array.from({ length: n }, (_, i) => {
    const offset = (i - (n - 1) / 2) * spacing;
    return [plot.console[0] + plot.along[0] * offset, plot.console[1] + plot.along[1] * offset] as const;
  });
}

/** Console size: long side along the building front. */
export const CONSOLE = { length: 4.4, depth: 0.8, height: 0.95 } as const;
const PILLAR = 1.1;
const ARCH_HALF = 3.45;

/** Collision for the FRONTEND city: buildings, consoles, the gate and the neighborhood arches. */
export function frontendColliders(): SolidCollider[] {
  const colliders: SolidCollider[] = [];
  for (const p of LESSON_PLOTS) {
    // Plots face ±X, so their width runs along z.
    const sideways = Math.abs(p.front[0]) > 0.5;
    const size = sideways ? ([p.depth, p.width] as const) : ([p.width, p.depth] as const);
    colliders.push(boxCollider(`frontend-lesson-${p.lesson}`, [p.x, p.z], size, p.height));
    const consoleSize = sideways ? ([CONSOLE.depth, CONSOLE.length] as const) : ([CONSOLE.length, CONSOLE.depth] as const);
    // The camera looks over the low console instead of jumping in front of it.
    colliders.push({ ...boxCollider(`frontend-console-${p.lesson}`, p.console, consoleSize, CONSOLE.height), seeThrough: true });
  }
  for (const side of [-1, 1]) {
    colliders.push(boxCollider(`frontend-gate-${side}`, [GATE.x + side * (GATE.width / 2), GATE.z], [PILLAR, PILLAR], 8));
    for (const n of NEIGHBORHOOD_IDS) {
      const { arch } = NEIGHBORHOODS[n];
      colliders.push({ ...boxCollider(`frontend-arch-${n}-${side}`, [arch.x + side * ARCH_HALF, arch.z], [0.8, 0.8], 5.5), seeThrough: true });
    }
  }
  return colliders;
}

/** Where the placeholder skyline must not stand (the same shape as cityLayout's ExclusionRect). */
export const FRONTEND_EXCLUSIONS: readonly Rect[] = [FRONTEND_BOUNDS, FRONTEND_APPROACH];

export const GATE_PILLAR_OFFSET = GATE.width / 2;
export const ARCH_PILLAR_OFFSET = ARCH_HALF;

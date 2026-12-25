import { LOT_PADS } from "./dealerships/lots";
import type { AreaId } from "./areas";

/**
 * The open world around the city, in the city's own coordinates (metres, x east, z south). Everything that is drawn,
 * walked or driven on, collided with or shown on the map comes from these numbers. The old city (±150 m) is not in here:
 * it keeps its own layout and its flat ground.
 */
export type Point = readonly [number, number];

/** Edge of the old city's square; its avenues end here and the new roads begin. */
export const CITY_EDGE = 150;

export interface RoundedRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  radius: number;
}

/** Playable land. Mountains rise across this line; an unseen barrier stands on their slope. */
export const PERIMETER: RoundedRect = { minX: -496, maxX: 546, minZ: -496, maxZ: 496, radius: 150 };
export const INNER_RING: RoundedRect = { minX: -190, maxX: 190, minZ: -190, maxZ: 190, radius: 46 };
export const OUTER_RING: RoundedRect = { minX: -430, maxX: 480, minZ: -430, maxZ: 430, radius: 110 };

export type RoadClass = "main" | "street" | "path";
/** Half-widths from the centre line and heights above the ground. The avenues' own numbers continue at the city's edge. */
export const ROAD_SIZE: Record<RoadClass, { road: number; walk: number }> = {
  main: { road: 5.5, walk: 9 },
  street: { road: 3.6, walk: 5.8 },
  path: { road: 0, walk: 1.7 },
};
export const LIFT = { road: 0.05, walk: 0.15, path: 0.08 } as const;

export interface RoadSpec {
  id: string;
  kind: RoadClass;
  points: readonly Point[];
  closed?: boolean;
  /** Foot bridges: rise of the arch in the middle, metres. Other paths follow the ground. */
  arch?: number;
}

export interface Roundabout {
  id: string;
  x: number;
  z: number;
  island: number;
  road: number;
  walk: number;
}
const roundabout = (id: string, x: number, z: number): Roundabout => ({ id, x, z, island: 9, road: 19, walk: 23 });
export const ROUNDABOUTS: readonly Roundabout[] = [
  roundabout("north", 0, INNER_RING.minZ),
  roundabout("south", 0, INNER_RING.maxZ),
  roundabout("west", INNER_RING.minX, 0),
  roundabout("east", INNER_RING.maxX, 0),
];

// ── Water ──────────────────────────────────────────────────────────────────────────────────────────

export const RIVER = { level: -3, depth: 7, bank: 15 } as const;
/** Centre line of the river: it comes out of the northern mountains and leaves through the southern ones. */
export const riverX = (z: number) => 290 + 19 * Math.sin(z / 118 + 0.4) + 6 * Math.sin(z / 47);
export const riverHalf = (z: number) => 16 + 2.5 * Math.sin(z / 71 + 2);

export interface Lake {
  id: "park-lake" | "mirror-lake" | "garden-pond";
  x: number;
  z: number;
  rx: number;
  rz: number;
  phase: number;
}
export const LAKE = { below: 1.5, depth: 4.5 } as const;
export const LAKES: readonly Lake[] = [
  { id: "park-lake", x: -330, z: 152, rx: 46, rz: 35, phase: 0.6 },
  { id: "mirror-lake", x: 112, z: -312, rx: 72, rz: 52, phase: 2.1 },
  { id: "garden-pond", x: -250, z: 371, rx: 31, rz: 25, phase: 4 },
];
/** Shore radius of a lake in the direction of an angle, as a factor of its ellipse. */
export const shoreFactor = (lake: Lake, angle: number) => 1 + 0.09 * Math.sin(angle * 3 + lake.phase) + 0.05 * Math.sin(angle * 5 + lake.phase * 2);

/** Rounded hills in the green areas, clear of every road. */
export const HILLS: readonly { x: number; z: number; radius: number; height: number }[] = [
  { x: -252, z: 236, radius: 42, height: 9 },
  { x: -388, z: 62, radius: 36, height: 5 },
  { x: 60, z: -228, radius: 26, height: 3.5 },
  { x: 214, z: -262, radius: 34, height: 6 },
];

// ── Roads ──────────────────────────────────────────────────────────────────────────────────────────

/** A closed line around a rectangle with round corners. */
export function roundedLoop({ minX, maxX, minZ, maxZ, radius }: RoundedRect, step = 5): Point[] {
  const points: Point[] = [];
  const count = Math.ceil((radius * Math.PI) / 2 / step);
  const corners = [[maxX - radius, minZ + radius, -Math.PI / 2], [maxX - radius, maxZ - radius, 0], [minX + radius, maxZ - radius, Math.PI / 2], [minX + radius, minZ + radius, Math.PI]] as const;
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= count; i += 1) {
      const a = start + (i / count) * (Math.PI / 2);
      points.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius]);
    }
  }
  return points;
}

/** A smooth closed walk through the given points. */
function curve(points: readonly Point[], closed: boolean, step = 4): Point[] {
  const at = (i: number) => (closed ? points[(i + points.length) % points.length]! : points[Math.max(0, Math.min(points.length - 1, i))]!);
  const out: Point[] = [];
  const spans = closed ? points.length : points.length - 1;
  for (let i = 0; i < spans; i += 1) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const count = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < count; k += 1) {
      const t = k / count;
      const mix = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      out.push([mix(0), mix(1)]);
    }
  }
  if (!closed) out.push(points.at(-1)!);
  return out;
}

/** A walk around a lake, `out` metres beyond its shore ellipse. */
const around = (id: Lake["id"], out: number): Point[] => {
  const lake = LAKES.find((l) => l.id === id)!;
  return Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const f = shoreFactor(lake, a);
    return [lake.x + Math.cos(a) * (lake.rx * f + out), lake.z + Math.sin(a) * (lake.rz * f + out)] as const;
  });
};
/** Along the river at a distance from its centre line; negative is the west bank. */
const promenade = (side: 1 | -1, from: number, to: number): Point[] =>
  Array.from({ length: Math.round((to - from) / 6) + 1 }, (_, i) => {
    const z = from + i * 6;
    return [riverX(z) + side * (riverHalf(z) + RIVER.bank + 5), z] as const;
  });
const acrossRiver = (z: number): Point[] => [[riverX(z) - riverHalf(z) - RIVER.bank - 5, z], [riverX(z) + riverHalf(z) + RIVER.bank + 5, z]];

const BRIDGE_Z = OUTER_RING.maxZ;
export const ROADS: readonly RoadSpec[] = [
  { id: "inner-ring", kind: "main", points: roundedLoop(INNER_RING), closed: true },
  { id: "outer-ring", kind: "main", points: roundedLoop(OUTER_RING), closed: true },
  { id: "north-avenue", kind: "main", points: [[0, -CITY_EDGE], [0, OUTER_RING.minZ]] },
  { id: "south-avenue", kind: "main", points: [[0, CITY_EDGE], [0, OUTER_RING.maxZ]] },
  { id: "west-avenue", kind: "main", points: [[-CITY_EDGE, 0], [OUTER_RING.minX, 0]] },
  { id: "east-avenue", kind: "main", points: [[CITY_EDGE, 0], [OUTER_RING.maxX, 0]] },
  // Residential quarter, north-west.
  { id: "maple-street", kind: "street", points: [[OUTER_RING.minX, -140], [INNER_RING.minX, -140]] },
  { id: "linden-street", kind: "street", points: [[OUTER_RING.minX, -290], [0, -290]] },
  { id: "garden-street", kind: "street", points: [[-310, OUTER_RING.minZ], [-310, 0]] },
  { id: "school-street", kind: "street", points: [[-120, INNER_RING.minZ], [-120, OUTER_RING.minZ]] },
  // Shopping quarter and suburb, south.
  { id: "market-street", kind: "street", points: [[OUTER_RING.minX, 310], [120, 310]] },
  { id: "gallery-street", kind: "street", points: [[120, INNER_RING.maxZ], [120, OUTER_RING.maxZ]] },
  { id: "theatre-street", kind: "street", points: [[-120, INNER_RING.maxZ], [-120, OUTER_RING.maxZ]] },
  { id: "cottage-street", kind: "street", points: [[-318, 310], [-318, OUTER_RING.maxZ]] },
  // Business quarter, east bank.
  { id: "exchange-street", kind: "street", points: [[410, OUTER_RING.minZ], [410, OUTER_RING.maxZ]] },
  { id: "bank-street", kind: "street", points: [[410, -215], [OUTER_RING.maxX, -215]] },
  { id: "harbour-street", kind: "street", points: [[410, 215], [OUTER_RING.maxX, 215]] },
  // Riverside walks and foot bridges.
  { id: "west-promenade-north", kind: "path", points: promenade(-1, -416, -11) },
  { id: "west-promenade-south", kind: "path", points: promenade(-1, 11, 416) },
  { id: "east-promenade-north", kind: "path", points: promenade(1, -416, -11) },
  { id: "east-promenade-south", kind: "path", points: promenade(1, 11, 416) },
  { id: "willow-footbridge", kind: "path", points: acrossRiver(150), arch: 2.4 },
  { id: "lantern-footbridge", kind: "path", points: acrossRiver(-190), arch: 2.4 },
  // Central Park.
  { id: "park-lake-walk", kind: "path", points: around("park-lake", 13), closed: true },
  { id: "park-loop", kind: "path", closed: true, points: curve([[-412, 24], [-300, 20], [-212, 28], [-206, 120], [-204, 210], [-200, 292], [-300, 294], [-412, 292], [-414, 160]], true) },
  { id: "park-axis", kind: "path", points: [[-206, 96], [-256, 96]] },
  { id: "park-square-west", kind: "path", points: curve([[-256, 96], [-268, 116], [-274, 140]], false) },
  { id: "park-meadow-walk", kind: "path", points: curve([[-256, 96], [-262, 60], [-300, 44], [-344, 64], [-350, 98]], false) },
  { id: "park-south-walk", kind: "path", points: curve([[-318, 204], [-318, 240], [-324, 294]], false) },
  { id: "park-footbridge", kind: "path", points: [[-344, 100], [-344, 204]], arch: 1.6 },
  // Mirror Lake and the garden pond.
  { id: "mirror-lake-walk", kind: "path", points: around("mirror-lake", 14), closed: true },
  { id: "mirror-lake-entry", kind: "path", points: curve([[9, -340], [24, -338], [33, -330]], false) },
  { id: "mirror-lake-gate", kind: "path", points: curve([[112, -199], [106, -222], [112, -246]], false) },
  { id: "garden-pond-walk", kind: "path", points: around("garden-pond", 9), closed: true },
  { id: "garden-pond-entry", kind: "path", points: [[-250, 316], [-250, 338]] },
];
export const VEHICLE_BRIDGES = [
  { id: "sunrise-bridge", x: riverX(0), z: 0, style: "cable" },
  { id: "north-bridge", x: riverX(-BRIDGE_Z), z: -BRIDGE_Z, style: "beam" },
  { id: "south-bridge", x: riverX(BRIDGE_Z), z: BRIDGE_Z, style: "beam" },
] as const;

/** Open squares: paved, with a fountain or a playground in the middle. */
export const SQUARES: readonly { id: string; area: AreaId; x: number; z: number; radius: number; use: "fountain" | "playground" }[] = [
  { id: "park-fountain", area: "central-park", x: -256, z: 96, radius: 12, use: "fountain" },
  { id: "gallery-square", area: "shopping", x: 60, z: 250, radius: 15, use: "fountain" },
  { id: "business-plaza", area: "business", x: 388, z: -101, radius: 12, use: "fountain" },
  { id: "park-playground", area: "central-park", x: -302, z: 250, radius: 12, use: "playground" },
  { id: "residential-playground", area: "residential", x: -261, z: -159, radius: 12, use: "playground" },
];

/** Places that must be level: courts and car parks. The land around them eases into their height. */
export const PADS: readonly { x: number; z: number; hx: number; hz: number }[] = [
  { x: -357, z: -158, hx: 15.5, hz: 9 },
  { x: -333, z: -68, hx: 16, hz: 11.5 },
  { x: 430, z: -266, hx: 4, hz: 10 },
  { x: 430, z: -350, hx: 4, hz: 7 },
  { x: -216, z: -309, hx: 8.5, hz: 4 },
  { x: -99, z: -309, hx: 8.5, hz: 4 },
  { x: -233, z: 324, hx: 7, hz: 4 },
  ...LOT_PADS,
];

/** Sports grounds of the residential quarter. */
export const COURTS = [
  { piece: "basketball-court", x: -357, z: -158, yaw: 0 },
  { piece: "tennis-court", x: -333, z: -68, yaw: 0 },
] as const;

import { AVENUE, CROSSING_OFFSET, RING, STREET, STREETS } from "@/features/world/config/streets";
import { ROADS, ROUNDABOUTS, type Point } from "@/features/world/openworld/plan";
import { halfWidths } from "@/features/world/openworld/terrain";
import { Path } from "./path";

/**
 * The roads that traffic uses, read from the two layouts the city is drawn from: city-streets.layout.json (the old city)
 * and openworld/plan.ts (the land around it). Nothing is invented here; what is left out, and why, is in LEFT_OUT.
 */
export type RoadKind = "main" | "avenue" | "street" | "quarter";

export interface RoadLine {
  id: string;
  kind: RoadKind;
  path: Path;
  closed: boolean;
  /** Half the width of the carriageway, and of road and pavements together, at a place. */
  half: (x: number, z: number) => { road: number; walk: number };
  /** Driven one way only: 1 along the path, -1 against it. */
  oneWay?: 1 | -1;
  /** Speed limit, m/s. */
  limit: number;
}

export const KMH = 1 / 3.6;
/** Speed limits: 60 km/h on the wide roads, less where the city is dense. */
const LIMIT: Record<RoadKind, number> = { main: 60 * KMH, avenue: 40 * KMH, street: 40 * KMH, quarter: 20 * KMH };

/** Inside the old city, whatever the road. */
export const CITY_LIMIT = 40 * KMH;

/** Right of way at junctions without lights: the higher number goes first. */
export const RANK: Record<RoadKind, number> = { main: 3, avenue: 2, street: 1, quarter: 0 };

export const LEFT_OUT = [
  { id: "tech-north", reason: "Ends after 26 m at the walkways of the Tech District: no room to turn round." },
  { id: "tech-east", reason: "Ends after 26 m at the walkways of the Tech District: no room to turn round." },
  { id: "competition-front", reason: "A 31 m dead end in front of the Arena." },
  { id: "south-avenue 78 to 164 m", reason: "The Marketplace stands across the avenue; what is left behind it is a dead end." },
] as const;

const street = (id: string) => {
  const found = STREETS.find((s) => s.id === id);
  if (!found) throw new Error(`No street ${id} in city-streets.layout.json`);
  return found;
};

/**
 * The side streets of the old city, from the middle of one avenue to the middle of the next. They are 4.8 m wide with
 * cars parked in them, too narrow for two cars to pass, so traffic uses each one way only.
 */
function quarterLines(): { id: string; points: Point[]; oneWay: 1 | -1 }[] {
  const [learningNorth, learningWest] = [street("learning-north"), street("learning-west")];
  const [competitionSouth, competitionWest] = [street("competition-south"), street("competition-west")];
  const [companySouth, companyEast] = [street("company-south"), street("company-east")];
  return [
    { id: "learning", points: [[0, learningNorth.from[1]], learningNorth.to, [learningWest.to[0], 0]], oneWay: 1 },
    { id: "competition", points: [[0, competitionSouth.from[1]], competitionSouth.to, [competitionWest.to[0], 0]], oneWay: -1 },
    { id: "company", points: [[0, companySouth.from[1]], companySouth.to, [companyEast.to[0], 0]], oneWay: 1 },
  ];
}

function layLines(): RoadLine[] {
  const lines: RoadLine[] = quarterLines().map(({ id, points, oneWay }) => ({ id, oneWay, kind: "quarter", path: new Path(points), closed: false, half: () => STREET, limit: LIMIT.quarter }));
  // The southern avenue is cut in two by the Marketplace: this is the piece between the plaza and the side streets.
  lines.push({ id: "south-avenue-inner", kind: "avenue", path: new Path([[0, 30], [0, street("competition-south").from[1]]]), closed: false, half: () => AVENUE, limit: LIMIT.avenue });
  for (const road of ROADS) {
    if (road.kind === "path") continue;
    let points = road.points;
    if (road.id.endsWith("avenue")) {
      const [x, z] = points[0]!;
      const reach = Math.hypot(x, z);
      const roundabout = ROUNDABOUTS.find((r) => Math.sign(r.x) === Math.sign(x) && Math.sign(r.z) === Math.sign(z))!;
      // The other avenues run through from the plaza; the southern one begins at its roundabout.
      points = [road.id === "south-avenue" ? [roundabout.x, roundabout.z] : [(x / reach) * 30, (z / reach) * 30], points.at(-1)!];
    }
    lines.push({
      id: road.id,
      kind: road.kind,
      path: new Path(road.closed ? [...points, points[0]!] : points),
      closed: road.closed ?? false,
      half: (x, z) => halfWidths(road, x, z),
      limit: LIMIT[road.kind],
    });
  }
  return lines;
}

let cached: readonly RoadLine[] | null = null;
export const roadLines = (): readonly RoadLine[] => (cached ??= layLines());

export interface Circle {
  id: string;
  x: number;
  z: number;
  /** Radius of the line that is driven. */
  drive: number;
  /** Outer edge of its carriageway. */
  road: number;
  /** Distance from the middle at which entering traffic waits, and that of the zebra crossings with half their depth. */
  line: number;
  crossing: { at: number; depth: number };
  signals: boolean;
}

/**
 * The ring road around the plaza has one lane and lights at its four entrances. The roundabouts of the open world are
 * painted with two; traffic uses the outer one, because every road that meets them has a single lane.
 */
export const CIRCLES: readonly Circle[] = [
  { id: "plaza-ring", x: 0, z: 0, drive: (RING.apron + RING.road) / 2, road: RING.road, line: CROSSING_OFFSET + 2.8, crossing: { at: CROSSING_OFFSET, depth: 1.5 }, signals: true },
  ...ROUNDABOUTS.map((r) => ({ id: `roundabout-${r.id}`, x: r.x, z: r.z, drive: (14 + r.road) / 2, road: r.road, line: r.walk + 3.8, crossing: { at: r.walk + 1.6, depth: 1.2 }, signals: false })),
];
/** Where people walk across the ring road from the avenues' pavements to the plaza; nothing is painted there. */
export const RING_WALKS = { across: AVENUE.road + 2.1, half: (RING.road - RING.apron) / 2 + 0.1, depth: 1.1 } as const;
/** Zebra crossings of the side streets, metres from the middle of the avenue. */
export const QUARTER_CROSSING = { at: AVENUE.road + 2.1, depth: 1 } as const;
/** At the Marketplace people cross the side streets farther out as well: its building stands behind the painted zebra. */
export const MARKET_CROSSING = { at: AVENUE.road + 3.9, depth: 2.7 } as const;

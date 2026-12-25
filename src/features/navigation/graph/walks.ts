import { BOULEVARD, FRONTEND_APPROACH, NEIGHBORHOOD_IDS, NEIGHBORHOODS } from "@/features/frontend-city/config/layout";
import { AVENUE, CROSSING_OFFSET, MARKET_SQUARE, RING, STREET, STREETS, TECH_PLATE } from "@/features/world/config/streets";
import { TECH_WALKWAY } from "@/features/world/config/worldLayout";
import { CITY_EDGE, ROADS, ROUNDABOUTS, SQUARES, type RoadSpec } from "@/features/world/openworld/plan";
import { halfWidths, inOldCity, openGroundAt, waterAt } from "@/features/world/openworld/terrain";
import type { Footing } from "./footing";
import { samples, weave, type Graph, type Line, type XZ } from "./graph";
import { around } from "./detour";
import { arc, beside, circle, outsideOf } from "./shapes";

const height = (x: number, z: number) => openGroundAt(x, z);
/** Middle of the pavements: of an avenue, a side street and the ring. */
const AVENUE_WALK = (AVENUE.road + AVENUE.walk) / 2;
const STREET_WALK = (STREET.road + STREET.walk) / 2;
const RING_WALK = (RING.road + RING.walk) / 2;
/** Grass between two ways that everybody walks over. */
const SHORTCUT = { every: 50, longest: 17 } as const;

/** The old city: pavements on both sides of everything, its painted crossings, the walkways and the lanes of FRONTEND. */
function oldCity(): Line[] {
  const lines: Line[] = [{ id: "plaza", kind: "sidewalk", points: circle(0, 0, RING.deck + 0.7), closed: true, height }];
  const line = (id: string, points: readonly XZ[], reach = 1) => lines.push({ id, kind: "sidewalk", points, height, reach });
  const a = AVENUE_WALK;
  const turn = Math.asin(a / RING_WALK);
  for (let quarter = 0; quarter < 4; quarter += 1) {
    const from = (quarter * Math.PI) / 2;
    line("ring-walk", arc(0, 0, RING_WALK, from + turn, from + Math.PI / 2 - turn));
    // Quarter turns of one arm: 0 = east, 1 = south, 2 = west, 3 = north.
    const [c, s] = [Math.round(Math.cos(from)), Math.round(Math.sin(from))];
    const at = (out: number, across: number): XZ => [c * out - s * across, s * out + c * across];
    const start = Math.sqrt((RING.deck + 0.7) ** 2 - a ** 2);
    line("avenue-crossing", [at(CROSSING_OFFSET, -a - 0.5), at(CROSSING_OFFSET, a + 0.5)]);
    for (const side of [-a, a]) {
      if (quarter !== 1) line("avenue-walk", [at(start, side), at(CITY_EDGE, side)]);
      else {
        // Around the marketplace, over its square.
        const { minZ, maxZ } = MARKET_SQUARE;
        const out = side * 1.95;
        line("avenue-walk", [[side, start], [side, minZ - 2], [out, minZ + 2], [out, maxZ - 3], [side, maxZ + 1], [side, CITY_EDGE]]);
      }
    }
  }
  line("market-square", [[-AVENUE_WALK * 1.95, MARKET_SQUARE.maxZ - 3], [AVENUE_WALK * 1.95, MARKET_SQUARE.maxZ - 3]]);
  for (const s of STREETS) {
    const [dx, dz] = [Math.sign(s.to[0] - s.from[0]), Math.sign(s.to[1] - s.from[1])];
    // Over the corner, or up to the avenue's own pavement.
    const [ax, az] = [s.from[0] - dx * STREET_WALK, s.from[1] - dz * STREET_WALK];
    const [bx, bz] = [s.to[0] + dx * STREET_WALK, s.to[1] + dz * STREET_WALK];
    for (const side of [-STREET_WALK, STREET_WALK]) line(s.id, [[ax - dz * side, az + dx * side], [bx - dz * side, bz + dx * side]]);
  }
  const { minX, maxX, minZ, maxZ } = TECH_PLATE;
  line("tech-walkway", [[minX, TECH_WALKWAY.z], [maxX, TECH_WALKWAY.z]]);
  line("tech-walkway", [[TECH_WALKWAY.x, minZ], [TECH_WALKWAY.x, maxZ]]);
  line("tech-walkway", [[minX, TECH_WALKWAY.z - STREET_WALK - 0.5], [minX, TECH_WALKWAY.z + STREET_WALK + 0.5]]);
  line("tech-walkway", [[TECH_WALKWAY.x - STREET_WALK - 0.5, maxZ], [TECH_WALKWAY.x + STREET_WALK + 0.5, maxZ]]);
  const path = (id: string, points: readonly XZ[]) => lines.push({ id, kind: "path", points, height, reach: 1 });
  const middle = (BOULEVARD.minZ + BOULEVARD.maxZ) / 2;
  // Beside the direction sign that stands in the middle of the approach.
  const gate = FRONTEND_APPROACH.maxX - 3;
  path("frontend-boulevard", [[BOULEVARD.minX, middle], [BOULEVARD.maxX, middle]]);
  path("frontend-approach", [[gate, -41 - STREET_WALK], [gate, middle]]);
  for (const id of NEIGHBORHOOD_IDS) {
    const { lane } = NEIGHBORHOODS[id];
    path(`frontend-${id}`, [[(lane.minX + lane.maxX) / 2, middle], [(lane.minX + lane.maxX) / 2, lane.minZ]]);
  }
  return lines;
}

/** Lengthens an open road at both ends, so that its pavements cross the road it ends at, where the zebra is. */
function overTheEnds(road: RoadSpec): readonly XZ[] {
  if (road.closed) return road.points;
  const extend = ([x, z]: XZ, [px, pz]: XZ): XZ => {
    if (inOldCity(x, z)) return [x, z];
    const l = Math.hypot(x - px, z - pz);
    return [x + ((x - px) / l) * 8, z + ((z - pz) / l) * 8];
  };
  const p = road.points;
  return [extend(p[0]!, p[1]!), ...(p.length > 2 ? p.slice(1, -1) : []), extend(p.at(-1)!, p.at(-2)!)];
}

function openWorld(): Line[] {
  const rounds = ROUNDABOUTS.map((r) => ({ id: r.id, x: r.x, z: r.z, radius: (r.road + r.walk) / 2 }));
  const squares = SQUARES.map((s) => ({ ...s, radius: s.radius - 2.5 }));
  const lines: Line[] = [
    ...rounds.map((r): Line => ({ id: `${r.id}-roundabout`, kind: "sidewalk", points: circle(r.x, r.z, r.radius), closed: true, height })),
    ...squares.map((s): Line => ({ id: s.id, kind: "path", points: circle(s.x, s.z, s.radius), closed: true, height })),
  ];
  for (const road of ROADS) {
    if (road.kind === "path") {
      for (const part of outsideOf(road.points, road.closed ?? false, squares)) lines.push({ id: road.id, kind: "path", ...part, height, reach: 12 });
      continue;
    }
    const middle = overTheEnds(road);
    for (const side of [-1, 1]) {
      const walk = beside(middle, (x, z) => {
        const size = halfWidths(road, x, z);
        return (side * (size.road + size.walk)) / 2;
      }, road.closed);
      for (const part of outsideOf(walk, road.closed ?? false, rounds)) lines.push({ id: road.id, kind: "sidewalk", ...part, height, reach: 1.5 });
    }
  }
  return [...lines, ...shortcuts(lines)];
}

/** Short ways over the grass between a park path and the pavement or path beside it: the plan draws few entrances. */
function shortcuts(lines: readonly Line[]): Line[] {
  const pavement = lines.filter((l) => l.kind === "sidewalk").flatMap((l) => samples(l.closed ? [...l.points, l.points[0]!] : l.points, 3));
  const found: Line[] = [];
  for (const road of ROADS) {
    if (road.kind !== "path" || road.arch) continue;
    for (const [x, z] of samples(road.closed ? [...road.points, road.points[0]!] : road.points, SHORTCUT.every).slice(1, -1)) {
      let best: XZ | null = null;
      let distance: number = SHORTCUT.longest;
      for (const [px, pz] of pavement) {
        const d = Math.hypot(px - x, pz - z);
        if (d < distance) [best, distance] = [[px, pz], d];
      }
      if (best && distance > 1) found.push({ id: "link", kind: "link", points: [[x, z], best], height, reach: 2 });
    }
  }
  return found;
}

/** Pavements, crossings, squares, park paths and foot bridges. */
export const buildWalkGraph = (footing: Footing): Graph =>
  weave([...oldCity(), ...openWorld()], {
    transport: "walk",
    bridge: (x, z) => waterAt(x, z) !== null,
    passable: (points) => around(points, footing.walled),
    kindOf: (points, kind) => {
      const inner = samples(points, 1).slice(1, -1);
      return inner.length > 0 && inner.filter(([x, z]) => footing.road(x, z)).length > inner.length * 0.4 ? "crossing" : kind;
    },
  });

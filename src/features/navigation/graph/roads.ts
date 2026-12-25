import { AVENUE, MARKET_SQUARE, RING, STREETS } from "@/features/world/config/streets";
import { LOTS, lotPoint } from "@/features/world/openworld/dealerships/lots";
import { CITY_EDGE, ROADS, ROUNDABOUTS } from "@/features/world/openworld/plan";
import { openGroundAt, waterAt } from "@/features/world/openworld/terrain";
import { weave, type Graph, type Line, type XZ } from "./graph";
import { circle, outsideOf } from "./shapes";

const height = (x: number, z: number) => openGroundAt(x, z);
const MIDDLE = (RING.apron + RING.road) / 2;

/** The old city's carriageways: four avenues that meet the ring around the plaza, and the side streets. */
function oldCity(): Line[] {
  const lines: Line[] = [
    // Traffic keeps to the right, so it goes round every island anticlockwise.
    { id: "plaza-ring", kind: "roundabout", points: circle(0, 0, MIDDLE), closed: true, oneWay: true, height },
    { id: "old-north-avenue", kind: "main", points: [[0, -MIDDLE], [0, -CITY_EDGE]], height, reach: 1.5 },
    { id: "old-east-avenue", kind: "main", points: [[MIDDLE, 0], [CITY_EDGE, 0]], height, reach: 1.5 },
    { id: "old-west-avenue", kind: "main", points: [[-MIDDLE, 0], [-CITY_EDGE, 0]], height, reach: 1.5 },
    // The square of the marketplace is for pedestrians: the avenue ends on both sides of it.
    { id: "old-south-avenue", kind: "main", points: [[0, MIDDLE], [0, MARKET_SQUARE.minZ - 2]], height, reach: 1.5 },
    { id: "old-south-avenue-end", kind: "main", points: [[0, MARKET_SQUARE.maxZ + 2], [0, CITY_EDGE]], height, reach: 1.5 },
  ];
  // Drawn up to the edge of an avenue; driven to its middle.
  const joined = ([x, z]: XZ): XZ => [Math.abs(x) === AVENUE.road ? 0 : x, Math.abs(z) === AVENUE.road ? 0 : z];
  for (const s of STREETS) lines.push({ id: s.id, kind: "street", points: [joined(s.from), joined(s.to)], height, reach: 1.5 });
  return lines;
}

function openWorld(): Line[] {
  const rounds = ROUNDABOUTS.map((r) => ({ id: r.id, x: r.x, z: r.z, radius: (r.island + r.road) / 2 }));
  const lines: Line[] = rounds.map((r) => ({ id: `${r.id}-roundabout`, kind: "roundabout", points: circle(r.x, r.z, r.radius), closed: true, oneWay: true, height }));
  for (const road of ROADS) {
    if (road.kind === "path") continue;
    for (const part of outsideOf(road.points, road.closed ?? false, rounds)) lines.push({ id: road.id, kind: road.kind, ...part, height, reach: 1.5 });
  }
  for (const lot of LOTS) {
    // From just inside the forecourt to the middle of the road it looks at.
    const [from, to] = [lotPoint(lot, 0, lot.hz - 3), lotPoint(lot, 0, lot.hz + lot.drive.toRoad)];
    lines.push({ id: `${lot.id}-drive`, kind: "drive", points: [from, to], height, reach: 6 });
  }
  return lines;
}

/** Everything a car may drive on, along its centre lines. */
export const buildRoadGraph = (): Graph => weave([...oldCity(), ...openWorld()], { transport: "car", bridge: (x, z) => waterAt(x, z) !== null });

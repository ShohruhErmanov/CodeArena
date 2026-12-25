import { buildFooting, type Footing } from "../graph/footing";
import { measure, sliceLine, type Transport, type XZ } from "../graph/graph";
import { buildRoadGraph } from "../graph/roads";
import { buildWalkGraph } from "../graph/walks";
import { indexEdges, roadAnchors, standingNear, walkOut, type EdgeIndex } from "./anchors";
import type { Outcome, Route } from "./route";
import { search, type Found } from "./search";
import { stepsOf } from "./steps";

/** Roads further away than this do not lead to a place any more, metres. */
const ROAD_REACH = 220;
/** A chosen point in a building or in the water: how far away the place to stand may be. */
const STAND_REACH = 45;

export interface Origin {
  x: number;
  z: number;
  yaw: number;
}
export interface Network {
  car: EdgeIndex;
  walk: EdgeIndex;
  footing: Footing;
}

let network: Network | null = null;
/** Both graphs; they do not depend on the graphics quality and are built once. */
export function getNetwork(): Network {
  if (network) return network;
  const footing = buildFooting();
  return (network = { footing, car: indexEdges(buildRoadGraph()), walk: indexEdges(buildWalkGraph(footing)) });
}

function assemble(index: EdgeIndex, transport: Transport, found: Found | null, before: readonly XZ[], after: readonly XZ[], goal: { x: number; z: number }): Route {
  const raw: XZ[] = [...before];
  for (const leg of found?.legs ?? []) raw.push(...sliceLine(leg.edge.points, leg.edge.along, leg.from, leg.to));
  raw.push(...after);
  const points = raw.filter((p, i) => i === 0 || Math.hypot(p[0] - raw[i - 1]![0], p[1] - raw[i - 1]![1]) > 0.05);
  if (points.length === 1) points.push(points[0]!);
  const along = measure(points);
  const first = found?.legs[0];
  const lead = first ? measure([...before, ...sliceLine(first.edge.points, first.edge.along, first.from, first.to).slice(0, 1)]).at(-1)! : 0;
  const end = points.at(-1)!;
  return {
    transport, points, along, length: along.at(-1)!, end,
    steps: found ? stepsOf(index.graph, found.legs, lead, points, along) : [{ kind: "arrive", along: along.at(-1)! }],
    gap: Math.hypot(end[0] - goal.x, end[1] - goal.z),
  };
}

function byCar({ car }: Network, from: Origin, goal: { x: number; z: number }, closed?: ReadonlySet<string>): Outcome {
  const starts = roadAnchors(car, from.x, from.z, ROAD_REACH, from.yaw);
  const ends = roadAnchors(car, goal.x, goal.z, ROAD_REACH);
  const found = search(car.graph, starts, ends, goal, closed);
  if (!found) return { ok: false, reason: "no-way" };
  const route = assemble(car, "car", found, [[from.x, from.z]], [], goal);
  const { leaving } = found.start;
  const [first] = found.legs;
  const around = leaving && first && (first.to > first.from ? leaving.forward : leaving.backward) > 0;
  // The way begins behind the car. Said until it has gone the first metres of it.
  return { ok: true, route: around ? { ...route, steps: [{ kind: "turn-around", along: Math.min(8, route.length / 2) }, ...route.steps] } : route };
}

function onFoot({ walk, footing }: Network, from: Origin, goal: { x: number; z: number }, closed?: ReadonlySet<string>): Outcome {
  const start = standingNear(footing, from.x, from.z, 12) ?? ([from.x, from.z] as const);
  const target = standingNear(footing, goal.x, goal.z, STAND_REACH)!;
  const out = walkOut(walk, footing, start[0], start[1]);
  const back = walkOut(walk, footing, target[0], target[1]);
  const found = search(walk.graph, out.anchors, back.anchors, { x: target[0], z: target[1] }, closed);
  // Straight over the lawn, when that is shorter than by the pavements.
  const direct = out.wayTo(target[0], target[1]);
  if (direct && direct.cost * 1.1 < (found?.cost ?? Infinity)) return { ok: true, route: assemble(walk, "walk", null, direct.points, [], goal) };
  if (!found) return { ok: false, reason: "no-way" };
  const foot = (leg: Found["legs"][number], at: number): XZ => sliceLine(leg.edge.points, leg.edge.along, at, at)[0]!;
  const [first, last] = [found.legs[0]!, found.legs.at(-1)!];
  const before = out.wayTo(...foot(first, first.from))?.points ?? [start];
  const after = [...(back.wayTo(...foot(last, last.to))?.points ?? [target])].reverse();
  return { ok: true, route: assemble(walk, "walk", found, before, after, goal) };
}

/** The way from where somebody is to a point of the world, by car over the roads or on foot over pavements and paths. */
export function planRoute(from: Origin, goal: { x: number; z: number }, transport: Transport, closed?: ReadonlySet<string>): Outcome {
  const net = getNetwork();
  // Beyond the mountains or in the middle of a lake there is no place to arrive at, whatever the transport.
  if (!Number.isFinite(goal.x + goal.z) || !standingNear(net.footing, goal.x, goal.z, STAND_REACH)) return { ok: false, reason: "no-ground" };
  return transport === "car" ? byCar(net, from, goal, closed) : onFoot(net, from, goal, closed);
}

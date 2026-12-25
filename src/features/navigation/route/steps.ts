import { pointAt, type Graph, type Transport, type XZ } from "../graph/graph";
import type { Step, StepKind } from "./route";
import type { Leg } from "./search";

/** Metres before and after a crossroads between which a turn is measured, and how near two instructions may be. */
const LOOK: Record<Transport, number> = { car: 9, walk: 4 };
const APART: Record<Transport, number> = { car: 14, walk: 9 };
const TURN = 35;
const SLIGHT = 20;
const SHARP = 150;

export const headingOf = ([ax, az]: XZ, [bx, bz]: XZ) => Math.atan2(bx - ax, bz - az);
/** Degrees to the right (positive) or left, from one heading to another. */
export function turnBetween(from: number, to: number): number {
  // Yaw grows to the left (0 = south, a quarter turn = east), so right is the other way.
  const d = ((((from - to) * 180) / Math.PI) % 360 + 540) % 360 - 180;
  return d === -180 ? 180 : d;
}

function kindOf(degrees: number): StepKind | null {
  const side = degrees > 0 ? "right" : "left";
  const size = Math.abs(degrees);
  if (size > SHARP) return "turn-around";
  if (size > TURN) return side;
  return size > SLIGHT ? `slight-${side}` : null;
}

/** Instructions for a way along the network. `offset`: metres of the route before its first leg. */
export function stepsOf(graph: Graph, legs: readonly Leg[], offset: number, points: readonly XZ[], along: readonly number[]): Step[] {
  const { transport } = graph;
  const total = along.at(-1)!;
  const steps: Step[] = [];
  const turnAt = (from: number, to: number) => {
    const look = LOOK[transport];
    const at = (s: number) => pointAt(points, along, Math.max(0, Math.min(total, s)));
    return turnBetween(headingOf(at(from - look), at(from)), headingOf(at(to), at(to + look)));
  };
  let s = offset;
  for (let i = 0; i < legs.length; i += 1) {
    const { edge, from, to } = legs[i]!;
    const start = s;
    s += Math.abs(to - from);
    if (edge.kind === "roundabout") {
      if (legs[i - 1]?.edge.kind === "roundabout") continue;
      // Every road that leaves the circle on the way counts as an exit, the one taken included.
      let exit = 0;
      let j = i;
      for (; legs[j]?.edge.kind === "roundabout"; j += 1) {
        const node = graph.nodes[legs[j]!.edge.to]!;
        if (legs[j + 1] && node.out.some((id) => graph.edges[id]!.kind !== "roundabout")) exit += 1;
      }
      if (legs[j]) steps.push({ kind: "roundabout", along: start, exit });
      continue;
    }
    const next = legs[i + 1];
    if (!next || next.edge.kind === "roundabout") continue;
    const node = graph.nodes[to > from ? edge.to : edge.from]!;
    const kind = kindOf(turnAt(s, s));
    // Where a road simply bends there is nothing to decide; a corner where one street ends in another is a turn.
    if (node.out.length < 3 && (next.edge.road === edge.road || kind?.startsWith("slight"))) continue;
    if (kind) steps.push({ kind, along: s });
  }
  const kept: Step[] = [];
  for (const step of steps) {
    const last = kept.at(-1);
    if (last && step.along - last.along < APART[transport]) {
      // Two corners of one crossroads: what counts is where one ends up going.
      if (last.kind === "roundabout") continue;
      const kind = step.kind === "roundabout" ? step.kind : kindOf(turnAt(last.along, step.along));
      kept.pop();
      if (kind) kept.push({ ...step, kind, along: last.along });
    } else kept.push(step);
  }
  return [...kept.filter((k) => k.along < total - 4), { kind: "arrive", along: total }];
}

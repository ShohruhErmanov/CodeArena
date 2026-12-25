import type { Transport, XZ } from "../graph/graph";

export type StepKind = "left" | "right" | "slight-left" | "slight-right" | "straight" | "turn-around" | "roundabout" | "arrive";

/** Something the traveller has to do, and where. */
export interface Step {
  kind: StepKind;
  /** Metres from the start of the route. */
  along: number;
  /** Which way out of a roundabout, from 1. */
  exit?: number;
}

export interface Route {
  transport: Transport;
  points: readonly XZ[];
  /** Metres from the start to each point. */
  along: readonly number[];
  length: number;
  steps: readonly Step[];
  /** Where it ends, and how far that is from the point that was asked for: a car stops at the road. */
  end: XZ;
  gap: number;
}

export type Failure = "no-ground" | "no-way";
export type Outcome = { ok: true; route: Route } | { ok: false; reason: Failure };

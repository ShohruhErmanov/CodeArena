import { create } from "zustand";
import type { Direction } from "@/features/onboarding/api";
import type { MapPlace } from "@/features/world/map/places";
import type { Transport } from "./graph/graph";
import { readPrefs, writePrefs, type NavigationPrefs } from "./prefs";
import type { Failure, Route, StepKind } from "./route/route";

/** Where the player wants to go. One at a time: a new one takes the place of the old. */
export interface Waypoint {
  x: number;
  y: number;
  z: number;
  /**
   * What was chosen, so that its name follows the interface language; "point" is any other spot of the map,
   * "education" a learning district the introduction leads to, with a marker of its own.
   */
  place: { kind: MapPlace["kind"]; id: string } | { kind: "education"; id: Direction } | { kind: "point" };
  chosenAt: number;
}

/**
 * idle: nothing chosen. planning: chosen, no answer yet. active: on the way. park: the car is as near as the roads go, the
 * rest is on foot. arrived: just got there. failed: no way, see `failure`.
 */
export type NavigationStatus = "idle" | "planning" | "active" | "park" | "arrived" | "failed";

/** Something worth saying once, aloud or to a screen reader. Distances in metres. */
export interface Announcement {
  serial: number;
  kind: "step" | "arrived" | "rerouted" | "park" | "failed";
  step?: StepKind;
  exit?: number;
  metres?: number;
}

interface NavigationState extends NavigationPrefs {
  waypoint: Waypoint | null;
  status: NavigationStatus;
  failure: Failure | "no-player" | null;
  route: Route | null;
  transport: Transport;
  /** The next instruction and the metres to it; both rounded, so they change a few times a second at most. */
  next: { kind: StepKind; exit?: number; metres: number } | null;
  /** Metres left to the end of the route. */
  remaining: number;
  announcement: Announcement | null;
  setWaypoint: (waypoint: Omit<Waypoint, "chosenAt">) => void;
  clear: () => void;
  setPrefs: (prefs: Partial<NavigationPrefs>) => void;
}

const REST = { status: "idle", failure: null, route: null, next: null, remaining: 0, announcement: null } as const;

export const useNavigationStore = create<NavigationState>()((set, get) => ({
  ...readPrefs(),
  ...REST,
  waypoint: null,
  transport: "walk",
  setWaypoint: (waypoint) => set({ ...REST, status: "planning", waypoint: { ...waypoint, chosenAt: Date.now() } }),
  clear: () => set({ ...REST, waypoint: null }),
  setPrefs: (prefs) => {
    set(prefs);
    const { miniMap, orientation, voice } = get();
    writePrefs({ miniMap, orientation, voice });
  },
}));

export const ROUTE_COLOR = "#ffc93c";
/** Marker of a learning destination: unlike the route, the player's cars and the places. */
export const EDUCATION_COLOR = "#22d3ee";

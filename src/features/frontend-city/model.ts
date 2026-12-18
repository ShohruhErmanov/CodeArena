import type { Catalog, CatalogChallenge, CatalogLesson, ChallengeState, PracticeTrack } from "@/features/practice/api";
import { LESSON_PLOTS, MAX_BEACONS, PLOTS_BY_LESSON, type LessonPlot, type NeighborhoodId } from "./config/layout";

/**
 * Practice catalogue → FRONTEND city. Pure functions: the 3D scene, the panels and the 2D map
 * all read the same model, so they cannot disagree. The city only reads: states come from the
 * server and are never computed or changed here.
 */

/** Tracks with a neighborhood. GIT (lessons 12, 22, 23) and the placeholder (13, no track) have none. */
export const NEIGHBORHOOD_BY_TRACK: Readonly<Partial<Record<PracticeTrack, NeighborhoodId>>> = {
  HTML: "html",
  CSS: "css",
  JAVASCRIPT: "javascript",
};

export function neighborhoodOf(track: PracticeTrack | null): NeighborhoodId | null {
  return track ? (NEIGHBORHOOD_BY_TRACK[track] ?? null) : null;
}

/**
 * - UNKNOWN: no catalogue (signed out, offline, still loading): the building stands, without state.
 * - CLOSED: the catalogue has no active lesson for this plot.
 * - LOCKED / OPEN / COMPLETED: derived from the lesson's challenges.
 */
export type BuildingState = "UNKNOWN" | "CLOSED" | "LOCKED" | "OPEN" | "COMPLETED";

/** Completed when every challenge is, open when any is available or completed, otherwise locked. */
export function buildingState(challenges: readonly CatalogChallenge[]): "LOCKED" | "OPEN" | "COMPLETED" {
  if (challenges.length > 0 && challenges.every((c) => c.state === "COMPLETED")) return "COMPLETED";
  return challenges.some((c) => c.state !== "LOCKED") ? "OPEN" : "LOCKED";
}

export interface LessonStats {
  total: number;
  completed: number;
  available: number;
  locked: number;
  /** Sum of every challenge's reward. */
  xp: number;
  /** Rewards of completed challenges (informational; the server owns XP). */
  xpEarned: number;
}

export function lessonStats(challenges: readonly CatalogChallenge[]): LessonStats {
  const count = (state: ChallengeState) => challenges.filter((c) => c.state === state).length;
  return {
    total: challenges.length,
    completed: count("COMPLETED"),
    available: count("AVAILABLE"),
    locked: count("LOCKED"),
    xp: challenges.reduce((sum, c) => sum + c.xpReward, 0),
    xpEarned: challenges.filter((c) => c.state === "COMPLETED").reduce((sum, c) => sum + c.xpReward, 0),
  };
}

export interface CityBuilding {
  plot: LessonPlot;
  /** The API's lesson for this plot, or null when the catalogue does not have it (yet). */
  lesson: CatalogLesson | null;
  state: BuildingState;
  challenges: readonly CatalogChallenge[];
  stats: LessonStats;
}

export interface FrontendCity {
  buildings: readonly CityBuilding[];
  byLesson: ReadonlyMap<number, CityBuilding>;
  /** Lessons of a neighborhood track that have no plot yet: new content waiting for a place in the city. */
  unplaced: readonly CatalogLesson[];
  /** Plots whose lesson has more challenges than the console holds; the panel still lists all. */
  overflow: readonly number[];
  authorAccess: boolean;
}

/** Builds the city for a catalogue, or the stateless city when there is none. */
export function buildFrontendCity(catalog: Catalog | null): FrontendCity {
  const lessons = new Map((catalog?.lessons ?? []).map((l) => [l.number, l]));
  const buildings = LESSON_PLOTS.map((plot): CityBuilding => {
    const lesson = lessons.get(plot.lesson) ?? null;
    // A plot only shows a lesson of its own neighborhood: never a Git lesson on an HTML plot.
    const fits = lesson !== null && neighborhoodOf(lesson.track) === plot.neighborhood;
    const challenges = fits ? lesson.challenges : [];
    let state: BuildingState;
    if (!catalog) state = "UNKNOWN";
    else if (!fits || lesson.status !== "ACTIVE") state = "CLOSED";
    else state = buildingState(challenges);
    return { plot, lesson: fits ? lesson : null, state, challenges, stats: lessonStats(challenges) };
  });
  const unplaced = (catalog?.lessons ?? []).filter((l) => neighborhoodOf(l.track) !== null && l.status === "ACTIVE" && !PLOTS_BY_LESSON.has(l.number));
  const overflow = buildings.filter((b) => b.challenges.length > MAX_BEACONS).map((b) => b.plot.lesson);
  return { buildings, byLesson: new Map(buildings.map((b) => [b.plot.lesson, b])), unplaced, overflow, authorAccess: catalog?.authorAccess ?? false };
}

/** Page of a challenge. Codes are kebab-case already; encoding keeps a malformed one from escaping the route. */
export function challengePath(code: string): string {
  return `/practice/frontend/${encodeURIComponent(code)}`;
}

export type ChallengeTarget =
  | { kind: "open"; path: string }
  /** `missing`: prerequisites the learner has not completed yet. */
  | { kind: "locked"; missing: CatalogChallenge["prerequisites"] };

/** Where a click on a challenge leads: its page, or a lock with what to finish first. Administrators bypass locks. */
export function challengeTarget(challenge: CatalogChallenge, authorAccess: boolean): ChallengeTarget {
  if (challenge.state === "LOCKED" && !authorAccess) {
    return { kind: "locked", missing: challenge.prerequisites.filter((p) => !p.completed) };
  }
  return { kind: "open", path: challengePath(challenge.code) };
}

/** Totals per neighborhood, for the 2D map and the area label. */
export function neighborhoodStats(city: FrontendCity, id: NeighborhoodId): LessonStats & { lessons: number } {
  const own = city.buildings.filter((b) => b.plot.neighborhood === id);
  const challenges = own.flatMap((b) => b.challenges);
  return { ...lessonStats(challenges), lessons: own.length };
}

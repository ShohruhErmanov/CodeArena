import type { Catalog, CatalogChallenge, CatalogLesson, ChallengeState, PracticeTrack } from "../api";

/** The technologies with a practice area of their own (Git has lessons but no challenges). */
export type AreaTrack = Exclude<PracticeTrack, "GIT">;

/**
 * One area per technology building of the city. The slug is the public address, so a 3D
 * building only has to navigate to `areaPath(track)`, and a lesson to `areaPath(track, number)`.
 */
const SLUGS: Record<AreaTrack, string> = { HTML: "html", CSS: "css", JAVASCRIPT: "javascript", REACT: "react", BACKEND: "backend", EXPRESS: "express" };
export const AREA_TRACKS = Object.keys(SLUGS) as AreaTrack[];

/** The 3D city, where learners choose a technology. */
export const CITY_PATH = "/";

export const areaOfSlug = (slug: string | undefined): AreaTrack | null => AREA_TRACKS.find((track) => SLUGS[track] === slug) ?? null;

export const isAreaTrack = (track: PracticeTrack | null): track is AreaTrack => track !== null && track in SLUGS;

/** The area of a technology, opened at a lesson when given. Content without an area leads to the city. */
export function areaPath(track: PracticeTrack | null, lesson?: number): string {
  if (!isAreaTrack(track)) return CITY_PATH;
  return `/practice/${SLUGS[track]}${lesson === undefined ? "" : `?lesson=${lesson}`}`;
}

/** Server-side technologies have challenge addresses of their own; every frontend technology lives under /practice/frontend. */
export const challengePath = (code: string, track: PracticeTrack | null = null): string => `/practice/${track === "BACKEND" || track === "EXPRESS" ? SLUGS[track] : "frontend"}/${code}`;

/** The lessons of one building, in order. Lessons without challenges have nothing to open. */
export const areaLessons = (catalog: Catalog, track: PracticeTrack | null): CatalogLesson[] =>
  catalog.lessons.filter((lesson) => lesson.track === track && lesson.challenges.length > 0);

/** Derived as the integration guide says: completed when all are, open when any is, else locked. */
export function lessonState({ challenges }: CatalogLesson): ChallengeState {
  if (challenges.every((c) => c.state === "COMPLETED")) return "COMPLETED";
  return challenges.some((c) => c.state !== "LOCKED") ? "AVAILABLE" : "LOCKED";
}

export interface AreaProgress {
  completed: number;
  total: number;
  xpEarned: number;
  xpTotal: number;
}

/** Sums of what the server reports. For display only: the server owns XP and completion. */
export function areaProgress(lessons: readonly CatalogLesson[]): AreaProgress {
  const challenges = lessons.flatMap((lesson) => lesson.challenges);
  const done = challenges.filter((c) => c.state === "COMPLETED");
  const xp = (list: readonly CatalogChallenge[]) => list.reduce((sum, c) => sum + c.xpReward, 0);
  return { completed: done.length, total: challenges.length, xpEarned: xp(done), xpTotal: xp(challenges) };
}

/** The challenge to go on with: the first open one that is not completed. */
export function currentChallenge(lessons: readonly CatalogLesson[]): { lesson: CatalogLesson; challenge: CatalogChallenge } | null {
  for (const lesson of lessons) {
    const challenge = lesson.challenges.find((c) => c.state === "AVAILABLE");
    if (challenge) return { lesson, challenge };
  }
  return null;
}

/** What still keeps a challenge closed, with the building it stands in. */
export function missingPrerequisites(catalog: Catalog, challenge: CatalogChallenge): Array<{ code: string; title: string; track: PracticeTrack | null }> {
  return challenge.prerequisites
    .filter((p) => !p.completed)
    .map(({ code, title }) => ({ code, title, track: catalog.lessons.find((lesson) => lesson.challenges.some((c) => c.code === code))?.track ?? null }));
}

export type NextStep = { kind: "ready"; code: string } | { kind: "done" } | { kind: "blocked" };

/**
 * Where "next" leads after a challenge, inside its own building: the following one in order
 * that this account may open, or else the first unfinished one. "done" only when the whole
 * building is completed; "blocked" when the rest waits for another building.
 */
export function nextStep(catalog: Catalog, code: string): NextStep {
  const track = catalog.lessons.find((lesson) => lesson.challenges.some((c) => c.code === code))?.track ?? null;
  const challenges = areaLessons(catalog, track).flatMap((lesson) => lesson.challenges);
  const current = challenges.findIndex((c) => c.code === code);
  const canOpen = (c: CatalogChallenge) => c.code !== code && (catalog.authorAccess || c.state !== "LOCKED");
  const next = challenges.slice(current + 1).find(canOpen) ?? challenges.find((c) => canOpen(c) && c.state !== "COMPLETED");
  if (next) return { kind: "ready", code: next.code };
  return challenges.every((c) => c.code === code || c.state === "COMPLETED") ? { kind: "done" } : { kind: "blocked" };
}

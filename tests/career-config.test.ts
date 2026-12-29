import { describe, expect, it } from "vitest";
import { HOMES, STARTER_HOME } from "../backend/src/config/homes";
import { CAREER_QUIZ, CURRENT_PHASE, PROVEN_STEPS, TUTORIAL } from "../backend/src/config/tutorial";
import { WORK_LIMITS } from "../backend/src/config/work";
import { LIMITS } from "@/features/work/api";
import { objectiveOf, pageOf } from "@/features/career/objective";
import type { StepCode } from "@/features/career/api";
import { STARTER_HOME as ROOM } from "@/features/interiors/plans/starterHome";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { planRoute } from "@/features/navigation/route/planner";
import { SPAWN } from "@/features/character/runtime";
import { CATALOGS } from "@/i18n/messages";
import { career } from "@/i18n/messages/career";

/** The server's missions and homes against the city and the texts of the client. */
describe("the tutorial", () => {
  it("has words for exactly the server's missions, steps and questions", () => {
    expect(Object.keys(career.en.missions).sort()).toEqual(TUTORIAL.map((m) => m.code).sort());
    expect(Object.keys(career.en.steps).sort()).toEqual(TUTORIAL.flatMap((m) => m.steps).sort());
    const words = Object.fromEntries(Object.entries(career.en.quiz).map(([code, q]) => [code, Object.keys(q.options).sort()]));
    expect(words).toEqual(Object.fromEntries(CAREER_QUIZ.map((q) => [q.code, [...q.options].sort()])));
  });

  it("can lead the player from the plaza to every place of an open mission", () => {
    const steps = TUTORIAL.filter((m) => m.phase === 1).flatMap((m) => m.steps) as StepCode[];
    const targets = steps.map((step) => ({ step, target: objectiveOf(step) }));
    // Everything that names a place has one.
    for (const { step, target } of targets) if (/^(visit|go|use|open-(?!map)|talk)-/.test(step)) expect(target, step).not.toBeNull();
    for (const { step, target } of targets) {
      if (!target?.id) continue;
      const outcome = planRoute(SPAWN, target, "walk");
      expect(outcome.ok && outcome.route.gap, step).toBeLessThan(LOCATIONS_BY_ID.get(target.id)!.radius);
    }
  });
});

describe("the daily work", () => {
  it("has the server's limits", () => {
    expect(LIMITS).toEqual(WORK_LIMITS);
  });
});

describe("missions done on a page", () => {
  it("have a page for every step the records prove, and no other open mission lacks a place", () => {
    const open = TUTORIAL.filter((m) => m.phase > 1 && m.phase <= CURRENT_PHASE).flatMap((m) => m.steps);
    expect([...open].sort()).toEqual([...PROVEN_STEPS].sort());
    for (const step of open as StepCode[]) expect(pageOf(step), step).toMatch(/^\/career\//);
  });
});

describe("the starter home", () => {
  const home = HOMES.find((h) => h.code === STARTER_HOME)!;
  it("is the room and the place of the city", () => {
    expect(ROOM.id).toBe(STARTER_HOME);
    expect(LOCATIONS_BY_ID.has(STARTER_HOME)).toBe(true);
    for (const locale of ["en", "uz", "ru"] as const) expect(CATALOGS[locale]).toHaveProperty(["career", "home", "profile", "homes", STARTER_HOME]);
  });
  it("holds everything the server says it holds, with a name for each", () => {
    expect(Object.keys(career.en.home.inventory.items).sort()).toEqual([...home.equipment].sort());
    const pieces = new Set(ROOM.furniture.map((f) => f.piece));
    const piece: Record<string, string> = { desk: "home-desk", "desk-chair": "home-chair", "keyboard-mouse": "keyboard", bookshelf: "bookcase" };
    for (const code of home.equipment) expect(pieces.has(piece[code] ?? code), code).toBe(true);
  });
});

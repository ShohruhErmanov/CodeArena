import { describe, expect, it } from "vitest";
import { FURNITURE, HOMES, SLOTS, STARTER_HOME } from "../backend/src/config/homes";
import { CAREER_QUIZ, CURRENT_PHASE, PROVEN_STEPS, TUTORIAL } from "../backend/src/config/tutorial";
import { WORK_LIMITS } from "../backend/src/config/work";
import { LIMITS } from "@/features/work/api";
import { isLook, objectiveOf, pageOf } from "@/features/career/objective";
import type { StepCode } from "@/features/career/api";
import { isHomeFurniture } from "@/features/interiors/pieceSizes";
import { INTERIORS, isHome } from "@/features/interiors/plans";
import type { HomeId } from "@/features/interiors/types";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { planRoute } from "@/features/navigation/route/planner";
import { SPAWN } from "@/features/character/runtime";
import { CATALOGS } from "@/i18n/messages";
import { LEVELS as JOB_LEVELS, CLOSED_LEVELS, CRITERIA, PROMOTION } from "../backend/src/config/progression";
import { LEVELS, SKILLS_FOR } from "@/features/employment/growthApi";
import { growth } from "@/i18n/messages/growth";
import { career } from "@/i18n/messages/career";
import { content } from "@/i18n/messages/content";
import { housing } from "@/i18n/messages/housing";

/** The server's missions and homes against the city and the texts of the client. */
describe("the tutorial", () => {
  it("has words for exactly the server's missions, steps and questions", () => {
    expect(Object.keys(career.en.missions).sort()).toEqual(TUTORIAL.map((m) => m.code).sort());
    expect(Object.keys(career.en.steps).sort()).toEqual(TUTORIAL.flatMap((m) => m.steps).sort());
    // What the guide says before each mission, and the reason beside each step.
    expect(Object.keys(career.en.hints).sort()).toEqual(TUTORIAL.flatMap((m) => m.steps).sort());
    for (const { code } of TUTORIAL) expect(career.en.brief, code).toHaveProperty(code);
    const words = Object.fromEntries(Object.entries(career.en.quiz).map(([code, q]) => [code, Object.keys(q.options).sort()]));
    expect(words).toEqual(Object.fromEntries(CAREER_QUIZ.map((q) => [q.code, [...q.options].sort()])));
  });

  it("can lead the player from the plaza to every place of an open mission", () => {
    const steps = TUTORIAL.filter((m) => m.phase === 1).flatMap((m) => m.steps) as StepCode[];
    const targets = steps.map((step) => ({ step, target: objectiveOf(step) }));
    // Everything that names a place has one.
    for (const { step, target } of targets) if (/^(visit|use|open-(?!map)|talk)-/.test(step)) expect(target, step).not.toBeNull();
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

describe("getting ahead", () => {
  it("has the server's levels in their order, and words for everything a review asks", () => {
    expect(LEVELS).toEqual([...JOB_LEVELS, ...CLOSED_LEVELS]);
    expect(Object.keys(career.en.level)).toEqual([...LEVELS]);
    expect(Object.keys(growth.en.criterion)).toEqual([...CRITERIA]);
    expect(SKILLS_FOR).toEqual(Object.fromEntries(Object.entries(PROMOTION).map(([level, p]) => [level, p.skillLevel])));
  });
});

describe("missions done on a page", () => {
  it("have a page for every step the records prove, and nothing of the later missions rests on the client's word but a look at a page", () => {
    for (const step of PROVEN_STEPS as StepCode[]) expect(pageOf(step), step).toMatch(/^\/(career|work|skills|practice)\b/);
    const later = TUTORIAL.filter((m) => m.phase > 1 && m.phase <= CURRENT_PHASE).flatMap((m) => m.steps) as StepCode[];
    for (const step of later) expect(PROVEN_STEPS.includes(step) || isLook(step), step).toBe(true);
  });
  it("lead to pages of the router and to skills that exist", () => {
    const steps = TUTORIAL.flatMap((m) => m.steps) as StepCode[];
    const skills = steps.map(pageOf).flatMap((page) => page?.match(/^\/skills\/(.+)$/)?.[1] ?? []);
    expect(skills).toEqual(["html-css", "javascript"]);
    for (const code of skills) expect(content.en.skills).toHaveProperty(code);
  });
});

describe("the homes", () => {
  it("are the server's homes, each a room and a place of the city one can walk to", () => {
    expect(Object.keys(INTERIORS).filter(isHome).sort()).toEqual(HOMES.map((h) => h.code).sort());
    expect(Object.keys(housing.en.homes)).toEqual(HOMES.map((h) => h.code));
    expect(HOMES[0]!.code).toBe(STARTER_HOME);
    for (const { code } of HOMES) {
      const place = LOCATIONS_BY_ID.get(code)!;
      const outcome = planRoute(SPAWN, { x: place.point[0], z: place.point[1] }, "walk");
      expect(outcome.ok && outcome.route.gap, code).toBeLessThan(place.radius);
      for (const locale of ["en", "uz", "ru"] as const) expect(CATALOGS[locale]).toHaveProperty(["world", "places", code, "name"]);
    }
  });

  it("hold everything the server says they hold, with a name for each", () => {
    expect(Object.keys(career.en.home.inventory.items).sort()).toEqual([...new Set(HOMES.flatMap((h) => h.equipment))].sort());
    const piece: Record<string, string> = { bed: "bed|large-bed", desk: "home-desk", "desk-chair": "home-chair", "keyboard-mouse": "keyboard", bookshelf: "bookcase", sofa: "home-sofa" };
    for (const { code, equipment } of HOMES) {
      const pieces = new Set(INTERIORS[code as HomeId].furniture.map((f) => f.piece));
      for (const thing of equipment) expect((piece[thing] ?? thing).split("|").some((p) => pieces.has(p)), `${code}: ${thing}`).toBe(true);
    }
  });

  it("have a place and a name for all furniture the server sells", () => {
    expect(Object.keys(housing.en.items).sort()).toEqual(FURNITURE.map((f) => f.code).sort());
    expect(Object.keys(housing.en.slots).sort()).toEqual([...SLOTS].sort());
    for (const { code } of HOMES) expect(Object.keys(INTERIORS[code as HomeId].slots).sort()).toEqual([...SLOTS].sort());
    for (const { code } of FURNITURE) expect(isHomeFurniture(code), code).toBe(true);
  });
});

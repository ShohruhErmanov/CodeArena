import { describe, expect, it } from "vitest";
import { HOMES, STARTER_HOME } from "../../src/config/homes.js";
import { CAREER_QUIZ, CURRENT_PHASE, PROVEN_STEPS, TUTORIAL } from "../../src/config/tutorial.js";
import { currentMission, missionViews, type MissionRow } from "../../src/modules/tutorial/domain/progress.js";

const row = (mission: string, status: MissionRow["status"], step = 0, completedAt: Date | null = status === "COMPLETED" ? new Date(0) : null): MissionRow => ({ mission, status, step, completedAt });
const states = (rows: MissionRow[], phase?: number) => missionViews(rows, phase).map((m) => m.state);

describe("configuration", () => {
  it("has the missions, each with steps, unique codes and whole rewards", () => {
    expect(new Set(TUTORIAL.map((m) => m.code)).size).toBe(TUTORIAL.length);
    expect(TUTORIAL.map((m) => m.phase)).toEqual(TUTORIAL.map((m) => m.phase).sort((a, b) => a - b));
    // A step belongs to one mission: the records and the words of the client know it by its code alone.
    expect(new Set(TUTORIAL.flatMap((m) => m.steps)).size).toBe(TUTORIAL.flatMap((m) => m.steps).length);
    for (const step of PROVEN_STEPS) expect(TUTORIAL.some((m) => m.steps.includes(step)), step).toBe(true);
    for (const { steps, reward } of TUTORIAL) {
      expect(steps.length).toBeGreaterThan(0);
      expect(new Set(steps).size).toBe(steps.length);
      expect(Number.isInteger(reward) && reward >= 0).toBe(true);
    }
    // docs/career-simulator/ECONOMY_DESIGN.md: 1,000 coins for the whole tutorial.
    expect(TUTORIAL.reduce((sum, m) => sum + m.reward, 0)).toBe(1000);
  });
  it("pays now only for a mission the server checks", () => {
    for (const m of TUTORIAL) if (m.phase <= CURRENT_PHASE && m.reward > 0) expect(["quiz", ...PROVEN_STEPS]).toContain(m.steps.at(-1));
  });
  it("has one right answer among several for every question, not always at the same place", () => {
    for (const q of CAREER_QUIZ) expect(q.options.filter((o) => o === q.answer)).toHaveLength(1);
    expect(new Set(CAREER_QUIZ.map((q) => q.options.indexOf(q.answer))).size).toBeGreaterThan(1);
  });
  it("has one free home, the starter home", () => {
    expect(HOMES.filter((h) => h.price === 0).map((h) => h.code)).toEqual([STARTER_HOME]);
  });
});

describe("missions as the player sees them", () => {
  it("opens the first one and closes those of later phases", () => {
    expect(states([])).toEqual(["AVAILABLE", ...Array(TUTORIAL.length - 1).fill("LOCKED")]);
    expect(states([], 3)).toEqual(TUTORIAL.map((m, i) => (i === 0 ? "AVAILABLE" : m.phase > 3 ? "CLOSED" : "LOCKED")));
    expect(currentMission(missionViews([]))?.code).toBe("welcome");
  });
  it("opens the next one after a completed or a skipped one", () => {
    expect(states([row("welcome", "COMPLETED", 2), row("visit-home", "SKIPPED", 1)]).slice(0, 4)).toEqual(["COMPLETED", "SKIPPED", "AVAILABLE", "LOCKED"]);
  });
  it("plays a replayed mission before going on", () => {
    const views = missionViews([row("welcome", "IN_PROGRESS", 0, new Date(0)), row("visit-home", "IN_PROGRESS", 2)]);
    expect(currentMission(views)?.code).toBe("welcome");
    expect(views[1]!.state).toBe("LOCKED");
    expect(views[1]!.step).toBe(2);
  });
  it("leaves a last step to somebody who began a mission when it had more of them", () => {
    const views = missionViews([row("welcome", "IN_PROGRESS", 3), row("visit-home", "COMPLETED", 5)]);
    expect(views[0]).toMatchObject({ state: "IN_PROGRESS", step: 1 });
    expect(views[1]).toMatchObject({ state: "COMPLETED", step: 4 });
  });
  it("has nothing to play after the last open one, and goes on when a later phase opens", () => {
    const done = TUTORIAL.filter((m) => m.phase === 1).map((m) => row(m.code, "COMPLETED", m.steps.length));
    expect(currentMission(missionViews(done, 1))).toBeNull();
    expect(currentMission(missionViews(done))?.code).toBe("prove-skills");
  });
});

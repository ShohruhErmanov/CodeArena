import { describe, expect, it } from "vitest";
import { LESSON_PLOTS } from "./config/layout";
import {
  buildFrontendCity,
  buildingState,
  challengePath,
  challengeTarget,
  lessonStats,
  neighborhoodOf,
  neighborhoodStats,
} from "./model";
import { catalogFixture, challenge, lesson } from "./testing/catalogFixture";

describe("track to neighborhood", () => {
  it("maps the three frontend tracks and nothing else", () => {
    expect(neighborhoodOf("HTML")).toBe("html");
    expect(neighborhoodOf("CSS")).toBe("css");
    expect(neighborhoodOf("JAVASCRIPT")).toBe("javascript");
    expect(neighborhoodOf("GIT")).toBeNull();
    expect(neighborhoodOf(null)).toBeNull();
  });
});

describe("building state", () => {
  it("is completed only when every challenge is", () => {
    expect(buildingState([challenge("a", "COMPLETED"), challenge("b", "COMPLETED")])).toBe("COMPLETED");
    expect(buildingState([challenge("a", "COMPLETED"), challenge("b", "LOCKED")])).toBe("OPEN");
  });
  it("is open when any challenge is available or completed", () => {
    expect(buildingState([challenge("a", "LOCKED"), challenge("b", "AVAILABLE")])).toBe("OPEN");
  });
  it("is locked when every challenge is, and when there are none", () => {
    expect(buildingState([challenge("a", "LOCKED")])).toBe("LOCKED");
    expect(buildingState([])).toBe("LOCKED");
  });
});

describe("buildFrontendCity", () => {
  it("stands every building without state when there is no catalogue", () => {
    const city = buildFrontendCity(null);
    expect(city.buildings).toHaveLength(37);
    expect(city.buildings.every((b) => b.state === "UNKNOWN" && b.lesson === null && b.challenges.length === 0)).toBe(true);
    expect(city.authorAccess).toBe(false);
  });

  it("maps lessons to buildings by number and keeps each challenge's own server state", () => {
    const city = buildFrontendCity(catalogFixture());
    const b24 = city.byLesson.get(24)!;
    expect(b24.plot.neighborhood).toBe("javascript");
    expect(b24.lesson?.number).toBe(24);
    expect(b24.challenges.map((c) => [c.code, c.state])).toEqual([
      ["l24-a", "AVAILABLE"],
      ["l24-b", "LOCKED"],
    ]);
    expect(b24.state).toBe("OPEN");
  });

  it("has no buildings for Git lessons or the placeholder", () => {
    const city = buildFrontendCity(catalogFixture());
    for (const n of [12, 13, 22, 23]) expect(city.byLesson.has(n)).toBe(false);
    expect(city.unplaced).toEqual([]);
  });

  it("closes a plot whose lesson is missing, inactive or of another track", () => {
    const catalog = catalogFixture({ 7: lesson(7, [], { status: "PLACEHOLDER" }), 8: lesson(8, [challenge("x")], { track: "GIT" }) });
    catalog.lessons = catalog.lessons.filter((l) => l.number !== 9);
    const city = buildFrontendCity(catalog);
    expect(city.byLesson.get(7)!.state).toBe("CLOSED");
    expect(city.byLesson.get(8)!.state).toBe("CLOSED");
    expect(city.byLesson.get(8)!.lesson).toBeNull();
    expect(city.byLesson.get(9)!.state).toBe("CLOSED");
  });

  it("reports new lessons without a place instead of failing", () => {
    const catalog = catalogFixture();
    catalog.lessons.push(
      { ...lesson(41, [challenge("js-new")]), number: 42 },
      { ...lesson(41, [challenge("react-1")]), number: 43, track: "GIT", status: "UNSUPPORTED" },
    );
    const city = buildFrontendCity(catalog);
    expect(city.unplaced.map((l) => l.number)).toEqual([42]);
    expect(city.buildings).toHaveLength(37);
  });

  it("flags lessons with more challenges than beacons", () => {
    const four = ["a", "b", "c", "d"].map((c) => challenge(`l30-${c}`));
    const city = buildFrontendCity(catalogFixture({ 30: lesson(30, four) }));
    expect(city.overflow).toEqual([30]);
    expect(city.byLesson.get(30)!.challenges).toHaveLength(4);
  });

  it("totals a neighborhood across its buildings", () => {
    const city = buildFrontendCity(catalogFixture());
    expect(neighborhoodStats(city, "html")).toMatchObject({ lessons: 5, total: 10, available: 5, locked: 5 });
    expect(neighborhoodStats(city, "javascript").lessons).toBe(18);
  });
});

describe("challenge targets", () => {
  const locked = challenge("css-tooltip", "LOCKED", {
    prerequisites: [
      { code: "css-form-states", title: "Form states", completed: false },
      { code: "css-counters", title: "Counters", completed: true },
    ],
  });

  it("opens available and completed challenges on the Practice page", () => {
    expect(challengeTarget(challenge("js-first-output"), false)).toEqual({ kind: "open", path: "/practice/frontend/js-first-output" });
    expect(challengeTarget(challenge("js-about-me", "COMPLETED"), false).kind).toBe("open");
  });

  it("keeps a student out of a locked challenge and lists only what is missing", () => {
    expect(challengeTarget(locked, false)).toEqual({ kind: "locked", missing: [{ code: "css-form-states", title: "Form states", completed: false }] });
  });

  it("lets administrators open locked challenges", () => {
    expect(challengeTarget(locked, true)).toEqual({ kind: "open", path: "/practice/frontend/css-tooltip" });
  });

  it("encodes the code in the path", () => {
    expect(challengePath("a/b")).toBe("/practice/frontend/a%2Fb");
  });
});

describe("lesson stats", () => {
  it("counts states and XP", () => {
    const stats = lessonStats([challenge("a", "COMPLETED", { xpReward: 20 }), challenge("b", "AVAILABLE", { xpReward: 35 }), challenge("c", "LOCKED", { xpReward: 50 })]);
    expect(stats).toEqual({ total: 3, completed: 1, available: 1, locked: 1, xp: 105, xpEarned: 20 });
  });
});

describe("plots", () => {
  it("cover the seeded curriculum exactly", () => {
    expect(LESSON_PLOTS.map((p) => p.lesson).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20, 21, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41,
    ]);
  });
});

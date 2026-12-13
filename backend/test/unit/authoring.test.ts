import { questionRows } from "../../src/modules/skills/domain/content.js";
import { loadConfig } from "../../src/config/env.js";
import { describe, expect, it } from "vitest";
import { checkRevision, draftFields, newVersion, publicationErrors, publicQuestion, type Detail } from "../../src/modules/assessments/authoring.js";
import { assessLevelEligibility } from "../../src/modules/skills/domain/eligibility.js";
import { scorePractical } from "../../src/modules/skills/domain/scoring.js";
import { ASSESSMENTS, CATEGORIES } from "../../prisma/seed-data/skills.js";
import { UPPER } from "../../prisma/seed-data/upper.js";

const question = { prompt: "First", options: [{ id: "a", text: "A" }, { id: "b", text: "B" }],
  correctOptionIds: ["b"], multiple: false, points: 1, explanation: "Private" };
const draft = { title: "Draft", kind: "MULTIPLE_CHOICE" as const, instructions: "Pick one",
  questions: [question], passingScore: 70, maxAttemptsPerDay: 3, timeLimitSeconds: null };
const row: Detail = {
  ...draft, status: "DRAFT", series: "original", revision: 2, version: 1, purpose: "SKILL_LEVEL", level: "BEGINNER",
  id: 1, code: "original", skillId: 1, targetRankId: null, targetRank: null, practical: null, isActive: false,
  skill: { name: "Example", code: "example", isActive: true, category: { isActive: true } },
  authorId: null, publisherId: null, archivedAt: null, publishedAt: null, createdAt: new Date(), updatedAt: new Date(),
  questions: [{ ...question, id: 1, assessmentId: 1, sortOrder: 0, difficulty: null }],
};

describe("assessment documents", () => {
  it("keeps local Docker judging disabled in production even with a development override", () => {
    const config = loadConfig({ NODE_ENV: "production", CODE_RUNNER: "docker",
      DATABASE_URL: "postgresql://localhost/example", JWT_SECRET: "x".repeat(32) });
    expect(config.codeRunner).toBe("disabled");
  });
  it("creates independent identities and separates rules from question content", () => {
    const id = newVersion();
    expect(id.version).toBe(1);
    expect(id.series).toBe(id.code);
    expect(newVersion().series).not.toBe(id.series);
    expect(draftFields(draft)).not.toHaveProperty("questions");
  });
  it("requires the current draft revision to save", () => {
    expect(() => checkRevision(row, 2, "save")).not.toThrow();
    expect(() => checkRevision(row, 1, "save")).toThrow();
    expect(() => checkRevision({ ...row, status: "PUBLISHED" }, 2, "save")).toThrow();
  });
  it("persists question order and strips answers and explanations from candidate views", () => {
    const rows = questionRows([{ ...question, prompt: "Last" }, question]);
    expect(rows.map((q) => q.sortOrder)).toEqual([0, 1]);
    expect(Object.keys(publicQuestion(row.questions[0]!))).toEqual(["id", "prompt", "options", "multiple", "points"]);
  });
  it("rejects incomplete, duplicated or inconsistent questions at publication", () => {
    expect(publicationErrors(row)).toEqual([]);
    expect(publicationErrors({ ...row, title: "", questions: [] })).toHaveLength(2);
    expect(publicationErrors({ ...row, questions: [...row.questions, ...row.questions] })).not.toEqual([]);
    expect(publicationErrors({ ...row, questions: [{ ...row.questions[0]!, correctOptionIds: ["z"] }] })).not.toEqual([]);
  });
  it("allows retirement of published versions only", () => {
    expect(() => checkRevision(row, 2, "archive")).toThrow();
    expect(() => checkRevision({ ...row, status: "PUBLISHED" }, 2, "archive")).not.toThrow();
    expect(() => checkRevision({ ...row, status: "ARCHIVED" }, 2, "publish")).toThrow();
  });
  it("copies into the same series with a fresh code and monotonic version", () => {
    const next = newVersion(row);
    expect(next.series).toBe("original");
    expect(next.code).not.toBe(row.series);
    expect(next.version).toBe(2);
    expect(() => checkRevision(row, 2, "revise")).toThrow();
  });
  it("keeps upper levels gated by prior verification", () => {
    expect(assessLevelEligibility({ currentLevel: "BEGINNER", target: "ADVANCED", skillActive: true,
      assessmentAvailable: true, hasPendingReview: false, attemptsInLast24h: 0, maxAttemptsPerDay: 3, prerequisites: [] }).allowed).toBe(false);
  });
  it("weights authored cases while preserving one point for legacy cases", () => {
    expect(scorePractical([{ passed: true, hidden: true, points: 3 }, { passed: false, hidden: false }], 75))
      .toMatchObject({ score: 75, passed: true });
  });
  it("has unique assessment codes and a single Junior technical assessment", () => {
    expect(ASSESSMENTS).toHaveLength(49);
    expect(new Set(ASSESSMENTS.map((a) => a.code)).size).toBe(ASSESSMENTS.length);
    expect(ASSESSMENTS.filter((a) => "rank" in a.target)).toMatchObject([
      { code: "rank-junior-technical", target: { rank: "JUNIOR" } },
    ]);
  });

  it("maps exactly one assessment to every skill and level without duplicate targets", () => {
    const codes = CATEGORIES.flatMap((c) => c.skills.map((s) => s.code));
    expect(new Set(codes).size).toBe(12);
    expect(UPPER).toHaveLength(24);
    for (const code of codes) {
      for (const level of ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"]) {
        const matches = ASSESSMENTS.filter((a) => "skill" in a.target && a.target.skill === code && a.target.level === level);
        expect(matches.map((a) => a.code)).toEqual([code + "-" + level.toLowerCase()]);
      }
    }
  });
});

// Independent reference checks on trusted seed data. No submitted code is evaluated.
type Event = [string, number, unknown];
type Jobs = [number, number, number][];
const references = {
  latest(events: Event[]) {
    return [...new Set(events.map(([id]) => id))].map((id) => events.filter(([key]) => key === id)
      .reduce((a, b) => a[1] > b[1] ? a : b));
  },
  expand(defs: Record<string, (string | [string])[]>, key: string) {
    function resolve(k: string, path: string[]): string {
      if (!Object.hasOwn(defs, k) || path.includes(k)) throw Error();
      return defs[k]!.map((t) => typeof t === "string" ? t : resolve(t[0], [...path, k])).join("");
    }
    try { return resolve(key, []); } catch { return null; }
  },
  evictions(capacity: number, accesses: string[]) {
    const cache = new Set<string>();
    const lost: string[] = [];
    for (const key of accesses) {
      cache.delete(key);
      cache.add(key);
      if (cache.size > capacity) {
        const first = [...cache][0]!;
        cache.delete(first);
        lost.push(first);
      }
    }
    return lost;
  },
  schedule(tasks: string[], edges: [string, string][]) {
    const order: string[] = [];
    while (order.length < tasks.length) {
      const next = [...tasks].sort().find((t) => !order.includes(t) && edges.every(([a,b]) => b !== t || order.includes(a)));
      if (!next) return null;
      order.push(next);
    }
    return order;
  },
  peak(intervals: [number, number][]) {
    let max = 0;
    let time: number | null = null;
    for (const t of intervals.map(([a]) => a).sort((a,b) => a-b)) {
      const count = intervals.filter(([a,b]) => a <= t && t < b).length;
      if (count > max) { max = count; time = t; }
    }
    return [max, time];
  },
  reward(jobs: Jobs) {
    const best = new Map<number, number>();
    for (const [start, end, value] of [...jobs].sort((a,b) => a[1]-b[1])) {
      const compatible = [...best].filter(([t]) => t <= start).map(([,v]) => v);
      best.set(end, Math.max(best.get(end) ?? 0, value + Math.max(0, ...compatible)));
    }
    return Math.max(0, ...best.values());
  },
};
for (const assessment of UPPER) {
  const p = assessment.practical;
  if (p) it("checks all examples and private cases for " + assessment.code, () => {
    const reference = references[p.functionName as keyof typeof references] as (...args: unknown[]) => unknown;
    for (const t of p.tests) expect(reference(...t.input)).toEqual(t.expected);
  });
}

import { describe, expect, it } from "vitest";
import { COMPANIES } from "../../prisma/seed-data/companies/index.js";
import { CATEGORIES } from "../../prisma/seed-data/skills.js";
import { REAPPLY_HOURS, SKILL_TRACKS, WEIGHTS } from "../../src/config/recruitment.js";
import { ApplicationState, HiringStage, PracticeTrack } from "../../src/generated/prisma/enums.js";
import { draw } from "../../src/modules/recruitment/domain/draw.js";
import { eligibility, proofOf, resumeGaps, type CareerFacts, type ResumeContent } from "../../src/modules/recruitment/domain/evidence.js";
import { bySkill, reapplyAt, weakSkills } from "../../src/modules/recruitment/domain/feedback.js";
import { canMove, hasEnded, isWalkable, pathAfter, stateOf, TRANSITIONS } from "../../src/modules/recruitment/domain/machine.js";
import { decide, isAnswerTo, pairingScore, pointsFor } from "../../src/modules/recruitment/domain/scoring.js";
import { begin, bestOf, currentView, taskScore, type TaskEvidence } from "../../src/modules/recruitment/domain/stage.js";
import { same, type Question } from "../../src/modules/recruitment/content/types.js";

const STATES = Object.values(ApplicationState);

describe("the state machine", () => {
  // Written out a second time on purpose: a change of the table must be a decision, not a slip.
  const LEGAL = `
    DRAFT>SUBMITTED DRAFT>WITHDRAWN SUBMITTED>UNDER_REVIEW SUBMITTED>WITHDRAWN
    UNDER_REVIEW>SHORTLISTED UNDER_REVIEW>REJECTED UNDER_REVIEW>WITHDRAWN
    SHORTLISTED>ASSESSMENT_REQUIRED SHORTLISTED>INTERVIEW_SCHEDULED SHORTLISTED>WITHDRAWN
    ASSESSMENT_REQUIRED>ASSESSMENT_IN_PROGRESS ASSESSMENT_REQUIRED>WITHDRAWN
    ASSESSMENT_IN_PROGRESS>INTERVIEW_SCHEDULED ASSESSMENT_IN_PROGRESS>REJECTED ASSESSMENT_IN_PROGRESS>WITHDRAWN
    INTERVIEW_SCHEDULED>INTERVIEW_COMPLETED INTERVIEW_SCHEDULED>WITHDRAWN
    INTERVIEW_COMPLETED>INTERVIEW_SCHEDULED INTERVIEW_COMPLETED>OFFER_PENDING INTERVIEW_COMPLETED>REJECTED INTERVIEW_COMPLETED>WITHDRAWN
    OFFER_PENDING>OFFER_ACCEPTED OFFER_PENDING>OFFER_DECLINED`.trim().split(/\s+/);

  it.each(STATES.flatMap((from) => STATES.map((to) => [from, to] as const)))("%s → %s", (from, to) => {
    expect(canMove(from, to)).toBe(LEGAL.includes(`${from}>${to}`));
  });

  it("ends in four states and nowhere else", () => {
    expect(Object.keys(TRANSITIONS).sort()).toEqual([...STATES].sort());
    expect(STATES.filter(hasEnded).sort()).toEqual(["OFFER_ACCEPTED", "OFFER_DECLINED", "REJECTED", "WITHDRAWN"]);
  });

  it("walks the selection of every company, to an offer and to a refusal", () => {
    for (const { code, hiringStages } of COMPANIES) {
      expect(isWalkable(hiringStages), code).toBe(true);
      for (const accepted of [true, false]) {
        let state: ApplicationState = "SUBMITTED";
        const go = (to: ApplicationState) => {
          if (to !== state) expect(canMove(state, to), `${code}: ${state} → ${to}`).toBe(true);
          state = to;
        };
        hiringStages.forEach((kind, i) => {
          expect(state).toBe(stateOf(kind, false));
          go(stateOf(kind, true));
          const next = hiringStages[i + 1] ?? null;
          pathAfter(kind, next, next !== null || accepted).forEach(go);
        });
        expect(state).toBe(accepted ? "OFFER_PENDING" : "REJECTED");
      }
    }
  });

  it("refuses selections it could not walk", () => {
    const S = HiringStage;
    for (const stages of [[], [S.SCREENING], [S.ASSESSMENT, S.TECHNICAL_INTERVIEW], [S.SCREENING, S.ASSESSMENT], [S.SCREENING, S.PAIRING, S.ASSESSMENT, S.TECHNICAL_INTERVIEW]]) expect(isWalkable(stages)).toBe(false);
    expect(isWalkable([S.SCREENING, S.TECHNICAL_INTERVIEW])).toBe(true);
  });
});

describe("scores", () => {
  const q = (ask: Question["ask"]): Question => ({ code: "q", skill: null, text: same("?"), ask });
  const choose = q({ type: "choose", options: ["a", "b"].map(same), answer: 1 });
  const say = q({ type: "say", options: [{ text: same("a"), points: 2 }, { text: same("b"), points: 1 }, { text: same("c"), points: 0 }] });
  const order = q({ type: "order", items: ["a", "b", "c", "d"].map(same), answer: [2, 0, 3, 1] });
  const line = q({ type: "line", code: "a\nb\nc", answer: [1, 2] });

  it("accepts only answers that fit the question", () => {
    expect([0, 1].map((a) => isAnswerTo(choose, a))).toEqual([true, true]);
    for (const wrong of [2, -1, 0.5, "1", null, undefined, [1]]) expect(isAnswerTo(choose, wrong)).toBe(false);
    for (const wrong of [0, [0, 1, 2], [0, 1, 2, 2], [0, 1, 2, 4], [0, 1, 2, 3, 0]]) expect(isAnswerTo(order, wrong)).toBe(false);
    expect(isAnswerTo(order, [3, 2, 1, 0])).toBe(true);
    expect([isAnswerTo(line, 2), isAnswerTo(line, 3)]).toEqual([true, false]);
  });

  it("gives points for them", () => {
    expect([0, 1].map((a) => pointsFor(choose, a))).toEqual([0, 1]);
    expect([0, 1, 2].map((a) => pointsFor(say, a))).toEqual([1, 0.5, 0]);
    expect([[2, 0, 3, 1], [2, 0, 1, 3], [0, 1, 2, 3]].map((a) => pointsFor(order, a))).toEqual([1, 0.5, 0]);
    expect([0, 1, 2].map((a) => pointsFor(line, a))).toEqual([0, 1, 1]);
  });

  it("takes five points for a hint, never below zero", () => {
    expect([pairingScore([100, 100, 100], 2), pairingScore([0, 0, 5], 3)]).toEqual([90, 0]);
  });
});

describe("the decision", () => {
  const all = (screening: number, assessment: number, technical: number) => [
    { kind: "SCREENING" as const, score: screening },
    { kind: "ASSESSMENT" as const, score: assessment },
    { kind: "TECHNICAL_INTERVIEW" as const, score: technical },
  ];
  it("weighs 100 in total, and shares out the weight of a part the company does not have", () => {
    expect(Object.values(WEIGHTS).reduce<number>((a, b) => a + b, 0)).toBe(100);
    const { parts, total } = decide(all(100, 50, 100), "JOB", false);
    expect(parts.map((p) => p.weight)).toEqual([18, 47, 35]);
    expect(total).toBe(76);
  });
  it.each([
    ["everything is good", all(80, 80, 80), "JOB", false, "JOB"],
    ["exactly enough", all(70, 70, 70), "JOB", false, "JOB"],
    ["one point less", all(69, 69, 69), "JOB", false, "IMPROVE"],
    ["one point less, with an internship", all(69, 69, 69), "JOB", true, "INTERNSHIP"],
    ["enough in total, one weak part", all(100, 100, 40), "JOB", true, "INTERNSHIP"],
    ["enough in total, one weak part, no internship", all(100, 100, 40), "JOB", false, "IMPROVE"],
    ["too little", all(54, 54, 54), "JOB", true, "REJECTED"],
    ["an internship was applied for", all(60, 60, 60), "INTERNSHIP", false, "INTERNSHIP"],
    ["two weak parts of an internship", all(100, 45, 49), "INTERNSHIP", false, "IMPROVE"],
  ] as const)("%s", (_name, stages, kind, internship, result) => {
    expect(decide(stages, kind, internship).result).toBe(result);
  });
  it("takes both talks as one interview", () => {
    expect(decide([...all(100, 100, 80), { kind: "FINAL_INTERVIEW", score: 60 }], "JOB", false).parts.at(-1)).toMatchObject({ part: "interview", score: 70 });
  });
});

const facts = (over: Partial<CareerFacts> = {}): CareerFacts => ({ name: "A", headline: null, skills: [], certificates: [], practice: [], projects: [], ...over });
const JUNIOR = { asked: "JUNIOR", reached: "JUNIOR" } as const;
const FRONTEND = { role: "FRONTEND", level: "JUNIOR" } as const;
const DAY = new Date("2026-12-20T00:00:00Z");
const verified = (code: string, at = DAY) => ({ code, name: code, level: "BEGINNER" as const, verifiedAt: at });
const project = (code: string, at = DAY) => ({ title: "P", about: "", skills: [code], verifiedAt: at });

describe("evidence", () => {
  it("counts a verified level, an approved project or enough practice, not a claim", () => {
    expect(proofOf("javascript", "BEGINNER", facts({ skills: [verified("javascript")] }))).toBe("VERIFIED");
    expect(proofOf("javascript", "INTERMEDIATE", facts({ skills: [verified("javascript")] }))).toBeNull();
    expect(proofOf("javascript", "BEGINNER", facts({ projects: [project("javascript")] }))).toBe("PROJECT");
    expect(proofOf("html-css", "BEGINNER", facts({ practice: [{ track: "HTML", completed: 3 }, { track: "CSS", completed: 2 }] }))).toBe("PRACTICE");
    expect(proofOf("html-css", "BEGINNER", facts({ practice: [{ track: "HTML", completed: 4 }, { track: "JAVASCRIPT", completed: 9 }] }))).toBeNull();
    expect(proofOf("html-css", "INTERMEDIATE", facts({ practice: [{ track: "HTML", completed: 50 }] }))).toBeNull();
  });
  it("asks for half of the required skills, for an internship one", () => {
    const skills = ["html-css", "javascript", "git-workflow"].map((code) => ({ code, level: "BEGINNER" as const, required: true }));
    const optional = { code: "react", level: "BEGINNER" as const, required: false };
    const one = facts({ skills: [verified("javascript"), verified("react")] });
    expect(eligibility("JOB", [...skills, optional], one, JUNIOR)).toMatchObject({ eligible: false, needed: 2, covered: 1 });
    expect(eligibility("INTERNSHIP", [...skills, optional], one, JUNIOR)).toMatchObject({ eligible: true, needed: 1 });
    const enough = facts({ skills: [verified("javascript"), verified("git-workflow")] });
    expect(eligibility("JOB", skills, enough, JUNIOR).eligible).toBe(true);
    // Skills alone lift nobody over a level.
    expect(eligibility("JOB", skills, enough, { asked: "JUNIOR_PLUS", reached: "JUNIOR" })).toMatchObject({ eligible: false, level: { met: false } });
    expect(eligibility("JOB", skills, enough, { asked: "JUNIOR_PLUS", reached: "MIDDLE" }).eligible).toBe(true);
  });
  it("names tracks and skills that exist", () => {
    for (const [skill, tracks] of Object.entries(SKILL_TRACKS)) {
      expect(CATEGORIES.flatMap((c) => c.skills.map((s) => s.code))).toContain(skill);
      for (const track of tracks) expect(Object.keys(PracticeTrack)).toContain(track);
    }
  });
  it("tells what a CV still needs", () => {
    const content: ResumeContent = { objective: "x".repeat(30), skills: ["javascript"], education: [], experience: [], languages: [{ name: "Uzbek", level: "NATIVE" }], githubUrl: null, portfolioUrl: null };
    expect(resumeGaps(null, facts())).toEqual(["OBJECTIVE", "SKILL", "LANGUAGE"]);
    expect(resumeGaps(content, facts())).toEqual([]);
    expect(resumeGaps({ ...content, objective: "short", skills: [] }, facts())).toEqual(["OBJECTIVE", "SKILL"]);
    expect(resumeGaps({ ...content, skills: [] }, facts({ skills: [verified("javascript")] }))).toEqual([]);
  });
});

describe("a passed test", () => {
  const test = (level: "BEGINNER" | "INTERMEDIATE") => facts({ certificates: [{ title: "T", score: 90, passedAt: DAY, skill: "javascript", level }] });
  it("shows its skill up to its level, without waiting for a mentor", () => {
    expect(proofOf("javascript", "INTERMEDIATE", test("INTERMEDIATE"))).toBe("TEST");
    expect(proofOf("javascript", "INTERMEDIATE", test("BEGINNER"))).toBeNull();
    expect(proofOf("javascript", "ADVANCED", test("INTERMEDIATE"))).toBeNull();
    expect(proofOf("nodejs", "BEGINNER", test("INTERMEDIATE"))).toBeNull();
  });
});

describe("the technical talk above Junior", () => {
  it("is half about harder things, and never for a Junior", () => {
    const talk = (level: "JUNIOR" | "MIDDLE") => begin("TECHNICAL_INTERVIEW", { role: "BACKEND", level }, "one", new Set(), null) as { questions: string[] };
    const hard = (q: { questions: string[] }) => q.questions.filter((c) => c.startsWith("hard-")).length;
    expect([talk("MIDDLE").questions.length, hard(talk("MIDDLE")), hard(talk("JUNIOR"))]).toEqual([8, 4, 0]);
  });
});

describe("feedback", () => {
  const ask = (code: string, skill: string | null): Question => ({ code, skill, text: same("?"), ask: { type: "choose", options: [], answer: 0 } });
  it("counts per skill and names the weak ones once", () => {
    const answered = bySkill([ask("a", "javascript"), ask("b", "javascript"), ask("c", "html-css"), ask("d", null)], { a: 1, b: 0.5, c: 1, d: 0 });
    expect(answered).toEqual([{ skill: "javascript", asked: 2, right: 1 }, { skill: "html-css", asked: 1, right: 1 }]);
    expect(weakSkills(answered, [{ skill: "javascript", score: 20 }, { skill: "nodejs", score: 80 }], ["git-workflow"])).toEqual(["javascript", "git-workflow"]);
  });
  it("lets one apply again after a day, or as soon as a weak skill has new evidence", () => {
    const hours = (h: number) => new Date(DAY.getTime() + h * 3_600_000);
    expect(reapplyAt(DAY, ["javascript"], facts(), hours(1))).toEqual(hours(REAPPLY_HOURS));
    expect(reapplyAt(DAY, ["javascript"], facts(), hours(REAPPLY_HOURS))).toBeNull();
    expect(reapplyAt(DAY, ["javascript"], facts({ skills: [verified("javascript", hours(1))] }), hours(2))).toBeNull();
    expect(reapplyAt(DAY, ["javascript"], facts({ projects: [project("javascript", hours(1))] }), hours(2))).toBeNull();
    expect(reapplyAt(DAY, ["javascript"], facts({ skills: [verified("javascript", hours(-1)), verified("react", hours(1))] }), hours(2))).not.toBeNull();
  });
});

describe("drawing", () => {
  const items = Array.from({ length: 10 }, (_, i) => ({ code: `q${i}` }));
  it("is the same for one application and differs between applications", () => {
    const of = (seed: string) => draw(items, 5, seed, new Set()).map((q) => q.code);
    expect(of("a")).toEqual(of("a"));
    expect(of("a")).not.toEqual(of("b"));
    expect(new Set(of("a")).size).toBe(5);
  });
  it("takes what the player has not met first", () => {
    const met = new Set(["q0", "q1", "q2", "q3", "q4", "q5"]);
    const drawn = draw(items, 5, "a", met).map((q) => q.code);
    expect(["q6", "q7", "q8", "q9"].every((code) => drawn.includes(code))).toBe(true);
  });
  it("gives the other assessment the second time, and asks about the code that was written", () => {
    const first = begin("ASSESSMENT", FRONTEND, "one", new Set(), null) as TaskEvidence;
    const second = begin("ASSESSMENT", FRONTEND, "two", new Set([first.task]), null) as TaskEvidence;
    expect(second.task).not.toBe(first.task);
    const talk = begin("TECHNICAL_INTERVIEW", FRONTEND, "one", new Set(), first.task);
    expect(talk.type === "questions" && talk.questions.length).toBe(10);
    expect(talk.type === "questions" && talk.questions.slice(8).every((q) => q.startsWith(first.task))).toBe(true);
  });
});

describe("a task", () => {
  const sub = (code: string, score: number) => ({ at: "", code, passed: [], score });
  it("counts the best attempt, the later one of equals", () => {
    expect(bestOf([sub("a", 50), sub("b", 80), sub("c", 80), sub("d", 10)])?.code).toBe("c");
    expect(taskScore("ASSESSMENT", { type: "task", task: "fs-stock", part: 1, parts: [{ submissions: [sub("a", 100)], hint: true }, { submissions: [sub("b", 50)], hint: false }] })).toBe(75);
  });
  it("goes on with the player's own code in the pairing session", () => {
    const evidence = begin("PAIRING", { role: "BACKEND", level: "JUNIOR" }, "x", new Set(), null) as TaskEvidence;
    evidence.parts[0]!.submissions.push(sub("function balance() {}", 0));
    evidence.part = 1;
    expect(currentView("PAIRING", evidence, "en")).toMatchObject({ part: 1, hint: null, left: 3, current: { starter: "function balance() {}\n\n" } });
  });
});

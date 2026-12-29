import { describe, expect, it } from "vitest";
import { SPRINT_PAY } from "../../src/config/economy.js";
import { SPRINT_TICKETS } from "../../src/config/employment.js";
import { CLOSED_LEVELS, LEVELS, PROMOTION, RAISE, REP, RETRO_CHANGE, RETRO_WELL, TICKET_XP } from "../../src/config/progression.js";
import { distinctWeeks } from "../../src/modules/career/domain/activity.js";
import { ADVICE, CHANGE, DEMO, STRENGTHS, WELL } from "../../src/modules/employment/content/reviews.js";
import { TEAM_LINES } from "../../src/modules/employment/content/team.js";
import { feedbackOf, type TicketRecord } from "../../src/modules/employment/domain/feedback.js";
import { evaluate, qualityOf, type Accepted, type WorkRecord } from "../../src/modules/employment/domain/review.js";
import { bandOf, promoted, raised, reaches, standingAt, titleOf, type Standing } from "../../src/modules/employment/domain/standing.js";
import { qualityOfRatings } from "../../src/modules/projects/domain/review.js";

const junior: Standing = { kind: "JOB", level: "JUNIOR", pay: SPRINT_PAY.JUNIOR.base, ticketBonus: SPRINT_PAY.JUNIOR.ticket };
const good = (n: number, level: Accepted["level"] = "JUNIOR"): Accepted[] => Array.from({ length: n }, () => ({ level, submissions: 1 }));
const slow = (n: number): Accepted[] => Array.from({ length: n }, () => ({ level: "JUNIOR", submissions: 3 }));
const record = (over: Partial<WorkRecord> = {}): WorkRecord => ({ standing: junior, state: "ACTIVE", accepted: [], sinceAgreed: [], skills: { BEGINNER: 0, INTERMEDIATE: 0 }, juniorTest: false, ...over });
const unmet = (r: WorkRecord) => evaluate(r).step!.criteria.filter((c) => !c.met).map((c) => c.code);

describe("the way to Junior+", () => {
  const ready = record({ accepted: good(6), skills: { BEGINNER: 2, INTERMEDIATE: 0 } });
  it("opens when every record is there, and keeps the place in the band", () => {
    expect(evaluate(ready).change).toEqual({ type: "PROMOTED", after: { kind: "JOB", level: "JUNIOR_PLUS", pay: SPRINT_PAY.JUNIOR_PLUS.base, ticketBonus: SPRINT_PAY.JUNIOR_PLUS.ticket } });
    const high = evaluate({ ...ready, standing: { ...junior, pay: bandOf(junior).max } }).change!.after;
    expect(high.pay).toBeGreaterThan(SPRINT_PAY.JUNIOR_PLUS.base);
    expect(high.pay).toBeLessThanOrEqual(bandOf(high).max);
  });
  it.each([
    ["probation still runs", { state: "PROBATION" }, "PROBATION"],
    ["one ticket is missing", { accepted: good(5) }, "TICKETS"],
    ["too many rounds of changes", { accepted: [...slow(3), ...good(3)] }, "QUALITY"],
    ["one skill only", { skills: { BEGINNER: 1, INTERMEDIATE: 0 } }, "SKILLS"],
  ] as const)("stays closed while %s", (_, over, code) => {
    const r = { ...ready, ...over } as WorkRecord;
    expect(unmet(r)).toEqual([code]);
    expect(evaluate(r).change?.type).not.toBe("PROMOTED");
  });
  it("forgets a bad beginning once enough good work follows", () => {
    expect(evaluate({ ...ready, accepted: [...good(4), ...slow(6)] }).step!.met).toBe(true);
  });
});

describe("the way to Middle", () => {
  const standing: Standing = { kind: "JOB", level: "JUNIOR_PLUS", pay: SPRINT_PAY.JUNIOR_PLUS.base, ticketBonus: SPRINT_PAY.JUNIOR_PLUS.ticket };
  const ready = record({ standing, accepted: [...good(3, "JUNIOR_PLUS"), ...good(9)], skills: { BEGINNER: 2, INTERMEDIATE: 2 }, juniorTest: true });
  it("asks for more than the way to Junior+, and work of one's own level", () => {
    expect(evaluate(ready).change).toMatchObject({ type: "PROMOTED", after: { level: "MIDDLE" } });
    expect(unmet({ ...ready, accepted: good(12) })).toEqual(["LEVEL_TICKETS"]);
    expect(unmet({ ...ready, juniorTest: false })).toEqual(["JUNIOR_TEST"]);
    expect(unmet({ ...ready, skills: { BEGINNER: 9, INTERMEDIATE: 1 } })).toEqual(["SKILLS"]);
  });
  it("ends there: nothing leads from Junior to a level in one jump, and none is open above", () => {
    expect(evaluate(record({ accepted: good(40, "MIDDLE"), skills: { BEGINNER: 9, INTERMEDIATE: 9 }, juniorTest: true })).step!.level).toBe("JUNIOR_PLUS");
    expect(evaluate({ ...ready, standing: { ...standing, level: "MIDDLE" } }).step).toBeNull();
    for (const level of CLOSED_LEVELS) expect(() => evaluate({ ...ready, standing: { ...standing, level } })).toThrow();
  });
});

describe("an internship", () => {
  const standing: Standing = { kind: "INTERNSHIP", level: "JUNIOR", pay: SPRINT_PAY.INTERNSHIP.base, ticketBonus: SPRINT_PAY.INTERNSHIP.ticket };
  it("becomes a job after probation, and brings no raise by itself", () => {
    const done = record({ standing, accepted: good(3), sinceAgreed: good(9) });
    expect(evaluate(done)).toMatchObject({ raise: null, change: { type: "TAKEN_ON", after: { kind: "JOB", level: "JUNIOR", pay: SPRINT_PAY.JUNIOR.base } } });
    expect(evaluate({ ...done, state: "PROBATION" }).change).toBeNull();
    expect(evaluate({ ...done, accepted: slow(3) }).change).toBeNull();
  });
});

describe("a raise", () => {
  const worth = RAISE.sprints * SPRINT_TICKETS;
  const after = (sinceAgreed: Accepted[], standing = junior) => evaluate(record({ standing, sinceAgreed })).change;
  it("needs two sprints' worth of tickets since the pay was agreed, and good ones", () => {
    expect(after(good(worth - 1))).toBeNull();
    expect(after(good(worth))).toEqual({ type: "RAISED", after: raised(junior, 10) });
    expect(after([...good(worth - 1), ...slow(1)])).toEqual({ type: "RAISED", after: raised(junior, 5) });
    expect(after(slow(worth))).toBeNull();
  });
  it("ends at the top of the band and never lowers the pay", () => {
    const { max } = bandOf(junior);
    expect(raised({ ...junior, pay: max - 60 }, 10).pay).toBe(max);
    const top = evaluate(record({ standing: { ...junior, pay: max }, sinceAgreed: good(worth) }));
    expect(top).toMatchObject({ raise: { top: true, percent: 0 }, change: null });
  });
  it("gives way to a promotion", () => {
    expect(evaluate(record({ accepted: good(6), sinceAgreed: good(worth), skills: { BEGINNER: 2, INTERMEDIATE: 0 } })).change!.type).toBe("PROMOTED");
  });
});

describe("standing", () => {
  it("compares levels, closed ones included", () => {
    expect([reaches("MIDDLE", "JUNIOR_PLUS"), reaches("JUNIOR", "JUNIOR_PLUS"), reaches("JUNIOR", "JUNIOR"), reaches("MIDDLE", "SENIOR")]).toEqual([true, false, true, false]);
  });
  it("keeps every promoted pay inside the new band", () => {
    for (const level of ["JUNIOR_PLUS", "MIDDLE"] as const) for (const pay of [0, 5000, 11_500, 99_999]) {
      const { pay: next } = promoted({ ...junior, pay }, { kind: "JOB", level });
      const { min, max } = bandOf({ kind: "JOB", level });
      expect(next).toBeGreaterThanOrEqual(min);
      expect(next).toBeLessThanOrEqual(max);
    }
  });
  it("knows what a contract said at an earlier moment, and its title then", () => {
    const at = (day: number) => new Date(Date.UTC(2026, 11, day));
    const events = [{ after: { ...junior, level: "MIDDLE" }, createdAt: at(20) }, { after: null, createdAt: at(15) }, { after: { ...junior, level: "JUNIOR_PLUS" }, createdAt: at(10) }];
    expect([standingAt(events, at(5)), standingAt(events, at(16))?.level, standingAt(events, null)?.level]).toEqual([null, "JUNIOR_PLUS", "MIDDLE"]);
    const terms = { title: { en: "Junior frontend developer", uz: "u", ru: "r" }, role: "FRONTEND", kind: "JOB", level: "JUNIOR" } as const;
    expect(titleOf(terms, junior).en).toBe("Junior frontend developer");
    expect(titleOf(terms, { kind: "JOB", level: "MIDDLE" }).en).toBe("Middle frontend developer");
  });
});

describe("feedback", () => {
  const ticket = (over: Partial<TicketRecord> = {}): TicketRecord => ({ submissions: 1, hints: 0, qaFailed: 0, notes: [], ...over });
  it("says only what the records show", () => {
    expect(feedbackOf([])).toEqual({ strengths: [], advice: [] });
    expect(feedbackOf([ticket(), ticket()])).toEqual({ strengths: ["CLEAN", "QA_CLEAN"], advice: [] });
    expect(feedbackOf([ticket({ submissions: 4, qaFailed: 2, notes: ["PR_TITLE", "VAR"] })])).toEqual({ strengths: [], advice: ["ODD_CASES", "ROUNDS"] });
    expect(feedbackOf([ticket({ notes: ["VAR", "VAR"] }), ticket({ notes: ["TODO"] }), ticket({ notes: ["TODO"] })]).advice).toEqual([{ note: "TODO" }]);
    expect(feedbackOf([ticket({ submissions: 3, hints: 0 }), ticket(), ticket(), ticket()]).advice).toEqual(["ASK"]);
  });
});

describe("numbers", () => {
  it("make each step ask for more, and work never pays reputation twice", () => {
    expect(PROMOTION.MIDDLE.tickets).toBeGreaterThan(PROMOTION.JUNIOR_PLUS.tickets);
    expect(SPRINT_PAY.JUNIOR.base).toBeLessThan(SPRINT_PAY.JUNIOR_PLUS.base);
    expect(SPRINT_PAY.JUNIOR_PLUS.base).toBeLessThan(SPRINT_PAY.MIDDLE.base);
    expect([TICKET_XP[1], TICKET_XP[2], TICKET_XP[3], REP.ticket, REP.cleanTicket, REP.project]).toEqual([20, 30, 50, 2, 3, 15]);
    expect(LEVELS).toEqual(["JUNIOR", "JUNIOR_PLUS", "MIDDLE"]);
  });
  it("count quality of tickets and projects", () => {
    expect([qualityOf([]), qualityOf([...good(2), ...slow(1)])]).toEqual([0, 66]);
    expect(qualityOfRatings([{ rating: "MEETS" }, { rating: "PARTIALLY_MEETS" }, { rating: "NOT_ASSESSED" }])).toBe(75);
    expect(qualityOfRatings([{ rating: "NOT_ASSESSED" }])).toBeNull();
  });
  it("count weeks from Monday to Sunday, gaps allowed", () => {
    const day = (d: string) => new Date(`${d}T12:00:00Z`);
    expect(distinctWeeks([])).toBe(0);
    // Monday 21 and Sunday 27 December 2026 are one week, the 28th begins the next.
    expect(distinctWeeks([day("2026-12-21"), day("2026-12-27"), null])).toBe(1);
    expect(distinctWeeks([day("2026-12-27"), day("2026-12-28"), day("2026-11-02")])).toBe(3);
  });
});

describe("texts", () => {
  it("cover every choice in three languages, with the Uzbek letters of the platform", () => {
    expect([Object.keys(WELL), Object.keys(CHANGE)]).toEqual([[...RETRO_WELL], [...RETRO_CHANGE]]);
    const all: Record<string, string>[] = [];
    const walk = (v: unknown): void => {
      if (typeof v !== "object" || v === null) return;
      if ("en" in v) all.push(v as Record<string, string>);
      else Object.values(v).forEach(walk);
    };
    walk([STRENGTHS, ADVICE, WELL, CHANGE, DEMO, TEAM_LINES]);
    expect(all.length).toBeGreaterThan(35);
    for (const t of all) {
      for (const locale of ["en", "uz", "ru"]) expect(t[locale]?.trim()).toBeTruthy();
      expect(t.uz).not.toMatch(/[a-zA-Z]['`‘]|[ogOG]’/);
      expect(t.ru).toMatch(/[а-яё]/i);
    }
  });
});

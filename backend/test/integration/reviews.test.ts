import { describe, expect, inject, it } from "vitest";
import { REP, TICKET_XP } from "../../src/config/progression.js";
import { findTicket } from "../../src/modules/work/content/index.js";
import { ApiClient } from "./client.js";
import { sql } from "./db.js";
import { at, board, complete, count, employee, offered, ok, plan, send, settle, submit } from "./work-client.js";

/** Reviews, promotions, moves and the talk after a sprint, end to end. */
const baseUrl = inject("baseUrl");

interface Criterion { code: string; current: number; needed: number; met: boolean }
interface Standing { kind: string; level: string; pay: number; company: string | null }
interface Review {
  level: string;
  job: null | {
    title: string; kind: string; level: string; pay: number; left: number; canAsk: boolean; reviewer: { name: string };
    step: null | { type: string; level: string; criteria: Criterion[]; met: boolean }; raise: null | { percent: number; criteria: Criterion[] }; outcome: null | { type: string; pay: number };
  };
  history: { type: string; title: string; from: Standing | null; to: Standing | null; criteria: Criterion[]; feedback: { strengths: string[]; advice: string[] } | null }[];
  rep: { total: number; latest: { source: string; amount: number; title: string }[] };
}
interface Retro {
  talk: null | {
    sprint: number; planned: number; finished: { code: string; submissions: number }[]; lines: { text: string }[]; lastTime: string | null;
    well: { code: string }[]; given: { well: string; change: string; seen: boolean; reply: { text: string } } | null;
  };
}
const review = (client: ApiClient) => ok<Review>(client, "GET", "/employment/review");
const ask = (client: ApiClient) => ok<Review>(client, "POST", "/employment/review");
const retro = (client: ApiClient) => ok<Retro>(client, "GET", "/employment/retro");
const unmet = (criteria: Criterion[]) => criteria.filter((c) => !c.met).map((c) => c.code);
async function sprint(client: ApiClient, tickets: string[]) {
  await plan(client, tickets);
  for (const ticket of tickets) await complete(client, ticket);
}
/** As if the tests of the platform had been passed (skills.test.ts passes them for real). */
const passed = (userId: string, where: string) =>
  sql(`INSERT INTO assessment_attempts (id, user_id, assessment_id, status, submitted_at, score, passed) SELECT gen_random_uuid(), $1, a.id, 'SCORED', now(), 100, true FROM assessments a LEFT JOIN skills s ON s.id = a.skill_id LEFT JOIN developer_ranks r ON r.id = a.target_rank_id WHERE a.status = 'PUBLISHED' AND ${where}`, [userId]);
const FIRST = ["karvonsoy-empty-basket", "karvonsoy-readable-price", "karvonsoy-apostrophe-search"];
const SECOND = ["karvonsoy-catalogue-prices", "karvonsoy-search-page", "karvonsoy-order-phone"];

describe("getting ahead", () => {
  it("leads by evidence from Junior over Junior+ and another company to Middle", async () => {
    const { client, userId, contract } = await employee("karvonsoy-frontend-junior");
    const before = (await review(client)).job!;
    expect(before).toMatchObject({ kind: "JOB", level: "JUNIOR", canAsk: false, outcome: null, step: { type: "PROMOTED", level: "JUNIOR_PLUS", met: false } });
    expect(unmet(before.step!.criteria)).toEqual(["PROBATION", "TICKETS", "QUALITY", "SKILLS"]);
    expect((await send(client, "POST", "/employment/review")).error?.code).toBe("REVIEW_TOO_EARLY");
    expect((await retro(client)).talk).toBeNull();
    expect((await send(client, "POST", "/employment/retro", { well: "read-first", change: "odd-cases" })).error?.code).toBe("NO_SPRINT_TO_TALK");

    // A sprint later there is something to talk about, but nothing to decide yet. Asking costs nothing and says what is missing.
    await sprint(client, FIRST);
    const { talk } = await retro(client);
    expect(talk).toMatchObject({ sprint: 1, planned: 3, given: null, lastTime: null });
    expect(talk!.finished.map((f) => [f.code, f.submissions])).toEqual(FIRST.map((code) => [code, 1]));
    expect((await send(client, "POST", "/employment/retro", { well: "everything", change: "odd-cases" })).status).toBe(400);
    const answers = await Promise.all([1, 2, 3].map(() => ok<Retro>(client, "POST", "/employment/retro", { well: "read-first", change: "odd-cases" })));
    for (const { talk: t } of answers) expect(t!.given).toMatchObject({ well: "read-first", change: "odd-cases", seen: false });
    expect((await ok<Retro>(client, "POST", "/employment/retro", { well: "small-steps", change: "ask-sooner" })).talk!.given).toMatchObject({ well: "read-first" });
    expect(await count("employment_events WHERE user_id = $1 AND type = 'RETROSPECTIVE'", userId)).toBe(1);
    const looked = await ask(client);
    expect(looked.history[0]).toMatchObject({ type: "REVIEWED", from: null, to: null });
    expect(looked.history[0]!.feedback!.strengths.length).toBeGreaterThan(0);
    expect(looked.job).toMatchObject({ level: "JUNIOR", canAsk: false });
    expect((await send(client, "POST", "/employment/review")).error?.code).toBe("REVIEW_TOO_EARLY");

    // Money and tickets alone are not enough: two proven skills are asked for as well.
    await sql("UPDATE developer_profiles SET xp = 900000 WHERE user_id = $1", [userId]);
    await sprint(client, SECOND);
    expect(unmet((await review(client)).job!.step!.criteria)).toEqual(["SKILLS"]);
    await passed(userId, "s.code IN ('javascript', 'html-css') AND a.level = 'BEGINNER'");
    const ready = (await review(client)).job!;
    expect(ready).toMatchObject({ canAsk: true, step: { met: true }, outcome: { type: "PROMOTED" } });
    // Two clicks at once: one promotion.
    const asked = await Promise.all([1, 2, 3].map(() => send<Review>(client, "POST", "/employment/review")));
    expect(asked.map((a) => a.status).sort()).toEqual([200, 409, 409]);
    const plus = await review(client);
    expect(plus.level).toBe("JUNIOR_PLUS");
    expect(plus.job).toMatchObject({ level: "JUNIOR_PLUS", title: "Junior+ frontend developer", pay: ready.outcome!.pay, left: 3, step: { level: "MIDDLE" } });
    expect(plus.job!.pay).toBeGreaterThan(ready.pay);
    expect(plus.history[0]).toMatchObject({ type: "PROMOTED", from: { level: "JUNIOR", pay: ready.pay }, to: { level: "JUNIOR_PLUS", pay: plus.job!.pay } });
    expect(await count("notifications WHERE user_id = $1 AND type = 'PROMOTED'", userId)).toBe(1);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'EMPLOYMENT_PROMOTED'", userId)).toBe(1);

    // The new tickets are on the board, the new pay on the payslip.
    expect((await board(client)).next.suggested).toEqual(["karvonsoy-coupon", "karvonsoy-sort-goods", "karvonsoy-reserve"]);
    await sprint(client, ["karvonsoy-coupon", "karvonsoy-sort-goods", "karvonsoy-reserve"]);
    const [slip] = await sql<{ items: { kind: string; amount: number }[] }>("SELECT p.items FROM payroll_records p JOIN sprints s ON s.id = p.sprint_id WHERE p.user_id = $1 ORDER BY s.number DESC LIMIT 1", [userId]);
    expect(slip!.items.find((i) => i.kind === "BASE")!.amount).toBe(plus.job!.pay);
    expect((await review(client)).job).toMatchObject({ left: 0 });

    // No tickets are left here, so the way on leads to another company: with one step, and never to two jobs at once.
    const offer = await offered(userId, "tangachi-fullstack-junior-plus");
    expect((await send(client, "POST", `/applications/${offer}/offer/accept`)).error?.code).toBe("ALREADY_EMPLOYED");
    await ok(client, "POST", `/applications/${offer}/offer/transfer`);
    await ok(client, "POST", `/applications/${offer}/offer/transfer`);
    const moved = await review(client);
    expect(moved.history[0]).toMatchObject({ type: "TRANSFERRED", from: { company: "Karvonsoy", pay: plus.job!.pay }, to: { company: "Tangachi", level: "JUNIOR_PLUS" } });
    expect(await sql("SELECT state, end_reason FROM employment_contracts WHERE id = $1", [contract])).toEqual([{ state: "ENDED", end_reason: "TRANSFERRED" }]);
    expect(await count("employment_contracts WHERE user_id = $1 AND ended_at IS NULL", userId)).toBe(1);
    await settle(offer);

    await passed(userId, "((s.code IN ('javascript', 'nodejs') AND a.level = 'INTERMEDIATE') OR (a.purpose = 'RANK_TECHNICAL' AND r.code = 'JUNIOR'))");
    await sprint(client, ["tangachi-split", "tangachi-statement", "tangachi-limits"]);
    expect(unmet((await review(client)).job!.step!.criteria)).toEqual(["PROBATION"]);
    await sprint(client, ["tangachi-minus-five", "tangachi-pay-twice", "tangachi-hidden-card"]);
    const middle = await ask(client);
    expect(middle).toMatchObject({ level: "MIDDLE", job: { level: "MIDDLE", title: "Middle full-stack developer", step: null } });
    expect((await board(client)).next.suggested).toEqual(["tangachi-retry", "tangachi-reconcile", "tangachi-transfer"]);

    // What the work brought besides money: each ticket once, and the profile is the sum of its ledger.
    const done = await sql<{ ticket_code: string }>("SELECT ticket_code FROM ticket_assignments WHERE user_id = $1 AND state = 'COMPLETED'", [userId]);
    expect(done).toHaveLength(15);
    const [xp] = await sql<{ n: string }>("SELECT sum(amount) AS n FROM xp_ledger WHERE user_id = $1 AND source = 'WORK_TICKET'", [userId]);
    expect(Number(xp!.n)).toBe(done.reduce((sum, t) => sum + TICKET_XP[findTicket(t.ticket_code)!.difficulty], 0));
    expect(middle.rep.total).toBe(15 * REP.cleanTicket);
    expect(middle.rep.latest[0]).toMatchObject({ source: "WORK_TICKET", amount: REP.cleanTicket });
  }, 400_000);

  it("raises the pay after two good sprints, and takes an intern on", async () => {
    const { client } = await employee("karvonsoy-frontend-junior");
    await sprint(client, FIRST);
    await sprint(client, SECOND);
    const { job } = await review(client);
    expect(job).toMatchObject({ step: { met: false }, raise: { percent: 10 }, outcome: { type: "RAISED" } });
    const raised = await ask(client);
    expect(raised.job).toMatchObject({ level: "JUNIOR", pay: job!.outcome!.pay, raise: { percent: 0 }, canAsk: false });
    expect(raised.job!.pay).toBeGreaterThan(job!.pay);

    const intern = await employee("karvonsoy-frontend-intern");
    // The first ticket needs two rounds of changes and is not a clean one; the other two are.
    await plan(intern.client, FIRST);
    await ok(intern.client, "POST", `${at(FIRST[0]!)}/start`);
    for (const again of ["", "\n"]) expect((await submit(intern.client, FIRST[0]!, [findTicket(FIRST[0]!)!.files[0]!.starter + again])).data.state).toBe("CHANGES_REQUESTED");
    expect((await submit(intern.client, FIRST[0]!)).data.state).toBe("APPROVED");
    await ok(intern.client, "POST", `${at(FIRST[0]!)}/merge`);
    for (const ticket of FIRST.slice(1)) await complete(intern.client, ticket);
    const probation = await ask(intern.client);
    expect(probation.history[0]).toMatchObject({ type: "TAKEN_ON", from: { kind: "INTERNSHIP" }, to: { kind: "JOB", level: "JUNIOR" } });
    expect(probation.job).toMatchObject({ kind: "JOB", level: "JUNIOR" });
    expect(probation.rep.total).toBe(REP.ticket + 2 * REP.cleanTicket);
  }, 240_000);

  it("is one's own business, takes nothing from the client, and stays as it was written", async () => {
    const stranger = new ApiClient(baseUrl);
    for (const path of ["/employment/review", "/employment/retro"]) expect((await stranger.get(path)).status).toBe(401);
    const { client, userId } = await employee("ishnavis-backend-junior");
    expect((await send(client, "POST", "/employment/retro", { well: "read-first", change: "odd-cases", level: "MIDDLE" })).status).toBe(400);
    await sprint(client, ["ishnavis-error-500", "ishnavis-days-left", "ishnavis-may-open"]);
    await ask(client);
    expect((await review((await employee("ishnavis-backend-junior")).client)).history).toEqual([]);
    for (const table of ["employment_events", "rep_ledger"]) {
      expect(await count(`${table} WHERE user_id = $1`, userId), table).toBeGreaterThan(0);
      await expect(sql(`UPDATE ${table} SET created_at = now()`), table).rejects.toThrow(/append-only|immutable|history/i);
      await expect(sql(`DELETE FROM ${table}`), table).rejects.toThrow(/append-only|immutable|history/i);
    }
  }, 120_000);
});

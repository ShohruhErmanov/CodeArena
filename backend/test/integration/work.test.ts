import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { ONBOARDING_STEPS } from "../../src/config/employment.js";
import { findTicket } from "../../src/modules/work/content/index.js";
import { WORK_SOLUTIONS } from "../unit/work-solutions.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

/** The daily work end to end: the real API, database and Docker sandbox. */
const baseUrl = inject("baseUrl");

interface TicketRow { code: string; title: string; state: string | null; begun: boolean; waitsFor: { code: string }[] }
interface Board {
  job: null | {
    state: string; onboarded: boolean; probation: { completed: number; needed: number };
    sprint: { number: number; tickets: TicketRow[] } | null; next: { number: number; size: number; suggested: string[] };
    pool: TicketRow[]; past: { number: number; planned: number; completed: number }[];
  };
}
interface Answer { passed: boolean; remarks: { kind: string; file: string | null; label?: string; passed?: boolean; text: string | null; line?: number | null }[] }
interface Ticket {
  state: string | null; inSprint: boolean; branch: string; files: { file: string; starter: string }[]; latest: { file: string; code: string }[] | null;
  criteria: { file: string; criteria: { id: string; label: string }[] }[]; hints: { given: string[]; left: number }; needs: { code: string; done: boolean }[];
  submissions: { number: number; title: string; durationMs: number; review: Answer; qa: Answer | null }[]; completedAt: string | null;
}
/** Nothing of a check may leave the server: what it runs, what it expects, or that it exists before it spoke. */
const KEYS = /"(cases|expect|run|before|checks|comment|solution|answer)"/;

async function send<T>(client: ApiClient, method: string, path: string, body?: unknown) {
  const response = await client.request<T>(method, path, body);
  expect(JSON.stringify(response.body), `${method} ${path}`).not.toMatch(KEYS);
  return { status: response.status, data: response.body.data!, error: response.body.error as { code: string; message: string } | undefined };
}
async function ok<T>(client: ApiClient, method: string, path: string, body?: unknown) {
  const { status, data, error } = await send<T>(client, method, path, body);
  expect(status, `${method} ${path}: ${JSON.stringify(error)}`).toBe(200);
  return data;
}
const count = async (query: string, ...params: unknown[]) => Number((await sql<{ n: string }>(`SELECT count(*) AS n FROM ${query}`, params))[0]!.n);

/** Hired through the offer; the first day is written as finished unless said otherwise (employment.test.ts walks it). */
async function hire(client: ApiClient, userId: string, vacancy: string, attempt = 1) {
  const id = randomUUID();
  const outcome = { ruleVersion: 1, result: "JOB", total: 90, parts: [], weak: [], weakSkills: [], offered: vacancy };
  await sql("INSERT INTO job_applications (id, user_id, vacancy_code, state, attempt, resume, outcome, submitted_at, decided_at, updated_at) VALUES ($1, $2, $3, 'OFFER_PENDING', $4, '{}', $5, now(), now(), now())", [id, userId, vacancy, attempt, JSON.stringify(outcome)]);
  await ok(client, "POST", `/applications/${id}/offer/accept`);
  const [contract] = await sql<{ id: string }>("SELECT id FROM employment_contracts WHERE application_id = $1", [id]);
  for (const step of ONBOARDING_STEPS) await sql("INSERT INTO onboarding_progress (contract_id, step) VALUES ($1, $2)", [contract!.id, step]);
  await sql("UPDATE employment_contracts SET onboarded_at = now() WHERE id = $1", [contract!.id]);
  return contract!.id;
}
async function employee(vacancy: string) {
  const registered = await registeredClient(baseUrl, "daily");
  return { ...registered, contract: await hire(registered.client, registered.userId, vacancy) };
}
const board = async (client: ApiClient) => (await ok<Board>(client, "GET", "/work")).job!;
const plan = (client: ApiClient, tickets: string[]) => ok<Board>(client, "POST", "/work/sprints", { tickets });
const at = (code: string) => `/work/tickets/${code}`;
const pull = (code: string, files = WORK_SOLUTIONS[code]!.files) => ({ title: "Do what the ticket asks for", description: "It was wrong before; I tried the odd cases by hand.", files });
const submit = (client: ApiClient, code: string, files?: string[]) => send<Ticket>(client, "POST", `${at(code)}/pull-requests`, pull(code, files));
async function complete(client: ApiClient, code: string) {
  await ok(client, "POST", `${at(code)}/start`);
  const { data, error } = await submit(client, code);
  expect(data?.state, `${code}: ${JSON.stringify(error ?? data.submissions[0])}`).toBe("APPROVED");
  return ok<Ticket>(client, "POST", `${at(code)}/merge`);
}

describe("the board", () => {
  it("is for whoever has a job and has finished the first day", async () => {
    for (const [method, path, body] of [["GET", "/work"], ["POST", "/work/sprints", { tickets: ["x"] }], ["POST", "/work/sprints/close"], ["GET", at("ishnavis-csv")], ["POST", `${at("ishnavis-csv")}/merge`]] as const) {
      expect([401, 403]).toContain((await new ApiClient(baseUrl).request(method, path, body)).status);
    }
    const { client, userId } = await registeredClient(baseUrl, "daily");
    expect((await ok<Board>(client, "GET", "/work")).job).toBeNull();
    expect((await send(client, "POST", "/work/sprints", { tickets: ["ishnavis-csv"] })).error?.code).toBe("NOT_EMPLOYED");
    expect((await send(client, "GET", at("ishnavis-csv"))).status).toBe(404);
    const contract = await hire(client, userId, "ishnavis-frontend-junior");
    await sql("UPDATE employment_contracts SET onboarded_at = NULL WHERE id = $1", [contract]);
    expect((await board(client)).onboarded).toBe(false);
    expect((await send(client, "POST", "/work/sprints", { tickets: ["ishnavis-reminder-form", "ishnavis-days-left", "ishnavis-may-open"] })).error?.code).toBe("FIRST_DAY_NOT_FINISHED");
  });

  it("plans a sprint once, with everything a ticket waits for", async () => {
    const { client, userId } = await employee("ishnavis-frontend-junior");
    const before = await board(client);
    expect(before).toMatchObject({ state: "PROBATION", sprint: null, next: { number: 1, size: 3 }, probation: { completed: 0, needed: 6 }, past: [] });
    expect(before.pool).toHaveLength(6);
    expect(before.pool.every((t) => t.state === null)).toBe(true);
    for (const tickets of [["ishnavis-agenda", "ishnavis-may-open", "ishnavis-csv"], ["ishnavis-may-open"], ["ishnavis-error-500", "ishnavis-may-open", "ishnavis-csv"], ["tangachi-fee", "ishnavis-may-open", "ishnavis-csv"]]) {
      expect((await send(client, "POST", "/work/sprints", { tickets })).error?.code, tickets.join()).toBe("PLAN_INVALID");
    }
    for (const body of [{ tickets: ["ishnavis-csv", "ishnavis-csv", "ishnavis-may-open"] }, { tickets: before.next.suggested, state: "COMPLETED" }, {}]) expect((await send(client, "POST", "/work/sprints", body)).status).toBe(400);
    const both = await Promise.all([1, 2].map(() => send<Board>(client, "POST", "/work/sprints", { tickets: before.next.suggested })));
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(both.find((r) => r.status === 409)!.error?.code).toBe("SPRINT_OPEN");
    expect((await board(client)).sprint!.tickets.map((t) => [t.code, t.state])).toEqual(before.next.suggested.map((code) => [code, "ASSIGNED"]));
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'SPRINT_PLANNED'", userId)).toBe(1);
  });
});

describe("a ticket", () => {
  it("is answered with useful comments until it is right, and completed once", async () => {
    const code = "ishnavis-reminder-form";
    const ticket = findTicket(code)!;
    const { client, userId } = await employee("ishnavis-frontend-junior");
    client.language = "uz";
    await plan(client, [code, "ishnavis-days-left", "ishnavis-agenda"]);
    const planned = await ok<Ticket>(client, "GET", at(code));
    expect(planned).toMatchObject({ state: "ASSIGNED", inSprint: true, files: [], latest: null, submissions: [], branch: "work/reminder-form", hints: { given: [], left: 3 } });
    expect(planned.criteria[0]!.criteria.map((c) => c.label)).toEqual(ticket.files[0]!.review.map((c) => c.label.uz));
    // What QA will try is not known beforehand.
    for (const { label } of ticket.files[0]!.qa) expect(JSON.stringify(planned)).not.toContain(label.uz);
    expect((await submit(client, code)).error?.code).toBe("TICKET_STATE");
    expect((await send(client, "POST", `${at(code)}/merge`)).error?.code).toBe("TICKET_STATE");
    const started = await ok<Ticket>(client, "POST", `${at(code)}/start`);
    expect(started.files[0]!.starter).toBe(ticket.files[0]!.starter);

    // 1. Unchanged: the reviewer asks for changes and says what is wrong.
    const first = await submit(client, code, [`${ticket.files[0]!.starter}var x = 1;\n`]);
    expect(first.data).toMatchObject({ state: "CHANGES_REQUESTED", submissions: [{ number: 1, qa: null }] });
    const comments = first.data.submissions[0]!.review.remarks;
    expect(comments.filter((r) => r.kind === "check" && !r.passed).map((r) => r.text)).toEqual(ticket.files[0]!.review.map((c) => c.comment.uz));
    expect(comments.filter((r) => r.kind === "note")).toMatchObject([{ file: ticket.files[0]!.file, line: ticket.files[0]!.starter.split("\n").length }]);

    // 2. A mistake in writing: only that is said.
    const broken = await submit(client, code, ["const form = ;"]);
    expect(broken.data.state).toBe("CHANGES_REQUESTED");
    const said = broken.data.submissions[0]!.review.remarks.filter((r) => r.text !== null);
    expect(said.map((r) => r.kind)).toEqual(["error"]);
    expect(said[0]!.text).toMatch(/1/);

    // 3. Careless: the reviewer is content, QA finds the odd case.
    const { files, careless } = WORK_SOLUTIONS[code]!;
    const [, from, to] = careless[0]!;
    const third = await submit(client, code, [files[0]!.replace(from, to)]);
    expect(third.data).toMatchObject({ state: "QA_FAILED", submissions: [{ number: 3, review: { passed: true }, qa: { passed: false } }, { number: 2 }, { number: 1 }] });
    expect(third.data.submissions[0]!.qa!.remarks.filter((r) => !r.passed)).toEqual([expect.objectContaining({ text: ticket.files[0]!.qa[0]!.comment.uz })]);
    expect((await send(client, "POST", `${at(code)}/merge`)).error?.code).toBe("TICKET_STATE");

    // 4. Right.
    const right = await submit(client, code);
    expect(right.data).toMatchObject({ state: "APPROVED", latest: [{ code: files[0] }], submissions: [{ number: 4, review: { passed: true }, qa: { passed: true } }, {}, {}, {}] });
    expect(right.data.submissions[0]!.durationMs).toBeGreaterThan(0);
    expect((await submit(client, code)).error?.code).toBe("TICKET_STATE");
    expect((await send(client, "POST", "/work/sprints/close")).error?.code).toBe("TICKET_STATE");
    const merges = await Promise.all([1, 2, 3].map(() => send<Ticket>(client, "POST", `${at(code)}/merge`)));
    expect(merges.map((m) => m.status).sort()).toEqual([200, 409, 409]);
    expect(await ok<Ticket>(client, "GET", at(code))).toMatchObject({ state: "COMPLETED", completedAt: expect.any(String) as string });
    expect((await send(client, "POST", `${at(code)}/start`)).error?.code).toBe("TICKET_STATE");
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'TICKET_COMPLETED'", userId)).toBe(1);
    // Nothing is paid in this phase.
    expect(await count("coin_transactions WHERE user_id = $1 AND type <> 'INITIAL_BALANCE'", userId)).toBe(0);
    expect(await count("xp_ledger WHERE user_id = $1", userId)).toBe(0);
    // What was handed in and answered cannot be rewritten, not even in the database.
    await expect(sql("UPDATE ticket_reviews SET passed = true")).rejects.toThrow();
    await expect(sql("DELETE FROM ticket_submissions")).rejects.toThrow();
  }, 60_000);

  it("refuses what does not fit, and records nothing then", async () => {
    const { client, userId } = await employee("ishnavis-frontend-junior");
    await plan(client, ["ishnavis-csv", "ishnavis-days-left", "ishnavis-may-open"]);
    await ok(client, "POST", `${at("ishnavis-csv")}/start`);
    const path = `${at("ishnavis-csv")}/pull-requests`;
    const good = pull("ishnavis-csv");
    for (const body of [{ ...good, files: [] }, { ...good, files: ["a", "b"] }, { ...good, files: ["x".repeat(20_001)] }, { ...good, files: ["a\0"] }, { ...good, files: "a" }, { ...good, title: "" }, { ...good, title: "x".repeat(121) }, { ...good, passed: true }, { ...good, state: "APPROVED" }, {}]) {
      expect((await send(client, "POST", path, body)).status, JSON.stringify(body).slice(0, 80)).toBe(400);
    }
    expect((await send(client, "POST", `${at("ishnavis-error-500")}/start`)).status).toBe(404);
    expect((await send(client, "POST", `${at("ishnavis-agenda")}/start`)).error?.code).toBe("TICKET_STATE");
    expect((await send(client, "POST", `${at("ishnavis-days-left")}/hint`)).error?.code).toBe("TICKET_STATE");
    expect(await count("ticket_submissions s JOIN ticket_assignments a ON a.id = s.assignment_id WHERE a.user_id = $1", userId)).toBe(0);
    // Another player sees their own work only.
    const other = await employee("ishnavis-frontend-junior");
    expect(await ok<Ticket>(other.client, "GET", at("ishnavis-csv"))).toMatchObject({ state: null, inSprint: false, files: [] });
  });

  it("gives three hints of the mentor, one after another, and no more", async () => {
    const { client } = await employee("tangachi-backend-junior");
    await plan(client, ["tangachi-minus-five", "tangachi-fee", "tangachi-hidden-card"]);
    await ok(client, "POST", `${at("tangachi-fee")}/start`);
    for (const n of [1, 2, 3]) expect((await ok<Ticket>(client, "POST", `${at("tangachi-fee")}/hint`)).hints).toEqual({ given: findTicket("tangachi-fee")!.hints.slice(0, n).map((h) => h.en), left: 3 - n });
    expect((await send(client, "POST", `${at("tangachi-fee")}/hint`)).error?.code).toBe("NO_HINTS_LEFT");
  });
});

describe("a sprint", () => {
  it("respects what waits, closes itself, and the second one ends the probation", async () => {
    const { client, userId } = await employee("tangachi-fullstack-junior");
    const first = ["tangachi-same-number", "tangachi-correction", "tangachi-receipt-date"];
    await plan(client, first);
    expect((await board(client)).sprint!.tickets.map((t) => t.waitsFor.map((w) => w.code))).toEqual([[], ["tangachi-same-number"], []]);
    expect((await send(client, "POST", `${at("tangachi-correction")}/start`)).error?.code).toBe("TICKET_WAITS");
    for (const code of first) await complete(client, code);
    const between = await board(client);
    expect(between).toMatchObject({ state: "PROBATION", sprint: null, probation: { completed: 3, needed: 6 }, next: { number: 2, size: 3 }, past: [{ number: 1, planned: 3, completed: 3 }] });
    expect(between.next.suggested).not.toContain("tangachi-same-number");
    expect((await send(client, "POST", "/work/sprints", { tickets: ["tangachi-same-number", "tangachi-fee", "tangachi-minus-five"] })).error?.code).toBe("PLAN_INVALID");

    // Closed early: one is done, one keeps its code and waits in the pool.
    await plan(client, ["tangachi-fee", "tangachi-minus-five", "tangachi-pay-twice"]);
    await complete(client, "tangachi-fee");
    await ok(client, "POST", `${at("tangachi-minus-five")}/start`);
    const draft = findTicket("tangachi-minus-five")!.files[0]!.starter;
    await submit(client, "tangachi-minus-five", [draft]);
    expect((await ok<Board>(client, "POST", "/work/sprints/close")).job).toMatchObject({ state: "PROBATION", sprint: null, probation: { completed: 4 }, past: [{ number: 2, planned: 3, completed: 1 }, { number: 1 }] });
    expect((await send(client, "POST", "/work/sprints/close")).error?.code).toBe("NO_SPRINT");
    // Only what was really begun has code to go on with.
    const waiting = (await board(client)).pool.filter((t) => t.state === "BACKLOG");
    expect(waiting.map((t) => [t.code, t.begun]).sort()).toEqual([["tangachi-minus-five", true], ["tangachi-pay-twice", false]]);
    expect(await ok<Ticket>(client, "GET", at("tangachi-minus-five"))).toMatchObject({ state: "BACKLOG", inSprint: false, latest: [{ code: draft }] });
    expect((await submit(client, "tangachi-minus-five")).error?.code).toBe("NO_SPRINT");

    await plan(client, ["tangachi-minus-five", "tangachi-evening-report", "tangachi-pay-twice"]);
    for (const code of ["tangachi-minus-five", "tangachi-pay-twice", "tangachi-evening-report"]) await complete(client, code);
    // One ticket is left: the last sprint is a short one.
    expect(await board(client)).toMatchObject({ state: "ACTIVE", probation: { completed: 7, needed: 6 }, next: { number: 4, size: 1, suggested: ["tangachi-hidden-card"] } });
    await plan(client, ["tangachi-hidden-card"]);
    await complete(client, "tangachi-hidden-card");
    expect((await board(client)).next).toEqual({ number: 5, size: 0, suggested: [] });
    expect(await count("notifications WHERE user_id = $1 AND type = 'SPRINT_CLOSED'", userId)).toBe(4);
    expect(await count("notifications WHERE user_id = $1 AND type = 'PROBATION_PASSED'", userId)).toBe(1);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'PROBATION_PASSED'", userId)).toBe(1);
  }, 180_000);

  it("ends with the job; what was completed stays, the rest can be taken up again", async () => {
    const { client, userId } = await employee("karvonsoy-frontend-junior");
    const tickets = ["karvonsoy-readable-price", "karvonsoy-empty-basket", "karvonsoy-apostrophe-search"];
    await plan(client, tickets);
    await complete(client, tickets[0]!);
    await ok(client, "POST", `${at(tickets[1]!)}/start`);
    await ok(client, "POST", `${at(tickets[1]!)}/hint`);
    await ok(client, "POST", "/employment/resign");
    expect((await ok<Board>(client, "GET", "/work")).job).toBeNull();
    expect(await sql("SELECT ticket_code, state FROM ticket_assignments WHERE user_id = $1 ORDER BY ticket_code", [userId])).toEqual([
      { ticket_code: tickets[2], state: "CANCELLED" }, { ticket_code: tickets[1], state: "CANCELLED" }, { ticket_code: tickets[0], state: "COMPLETED" },
    ]);
    // One's own old work can still be read.
    expect(await ok<Ticket>(client, "GET", at(tickets[0]!))).toMatchObject({ state: "COMPLETED", inSprint: false });
    expect((await send(client, "POST", `${at(tickets[1]!)}/start`)).error?.code).toBe("NOT_EMPLOYED");
    await hire(client, userId, "karvonsoy-frontend-junior", 2);
    expect(await board(client)).toMatchObject({ sprint: null, next: { number: 1 }, probation: { completed: 1 }, past: [] });
    await plan(client, [tickets[1]!, tickets[2]!, "karvonsoy-catalogue-prices"]);
    expect(await ok<Ticket>(client, "GET", at(tickets[1]!))).toMatchObject({ state: "ASSIGNED", hints: { left: 2 } });
  }, 60_000);
});

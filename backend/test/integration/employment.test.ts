import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { ONBOARDING_STEPS } from "../../src/config/employment.js";
import { TUTORIAL } from "../../src/config/tutorial.js";
import { dayOf, questionsOf } from "../../src/modules/employment/content/index.js";
import type { Question } from "../../src/modules/recruitment/content/types.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface Offer {
  state: string; pay: number; ticketBonus: number; expiresAt: string; band: { min: number; max: number }; fictional: boolean; employer: string | null; title: string; probationSprints: number;
  duties: string[]; benefits: string[]; conditions: string[]; people: { hr: { name: string }; lead: { name: string }; mentor: { name: string }; colleagues: { name: string }[] };
  negotiation: { step: number; arguments: { code: string; shown: boolean }[]; asked: number | null; answered: number | null } | null;
}
interface Step { code: string; state: string; talk: { person: { name: string }; text: string }[]; sections: { title: string; items: string[] }[]; task: { title: string } | null }
interface Employment {
  fictional: boolean; wrong?: string[]; past: { company: { code: string }; endReason: string; onboarded: boolean }[];
  job: { id: string; state: string; pay: number; company: { code: string }; onboardedAt: string | null; firstDay: { now: string | null; steps: Step[]; questions: { code: string }[] }; mentor: { name: string; topics: { code: string; reply: string }[]; learn: { code: string; tracks: string[] }[]; progress: unknown } | null } | null;
}
const KEYS = /"(answer|answers|points|cases|expect|checks|evidence)"/;

async function send<T>(client: ApiClient, method: string, path: string, body?: unknown) {
  const response = await client.request<T>(method, path, body);
  expect(JSON.stringify(response.body), `${method} ${path}`).not.toMatch(KEYS);
  return { status: response.status, data: response.body.data!, error: response.body.error as { code: string; message: string; details?: Record<string, unknown> } | undefined };
}
async function ok<T>(client: ApiClient, method: string, path: string, body?: unknown) {
  const { status, data, error } = await send<T>(client, method, path, body);
  expect(status, `${method} ${path}: ${JSON.stringify(error)}`).toBe(200);
  return data;
}
const count = async (query: string, ...params: unknown[]) => Number((await sql<{ n: string }>(`SELECT count(*) AS n FROM ${query}`, params))[0]!.n);

/** Coins moved, apart from what a new wallet starts with. */
const moved = (userId: string) => count("coin_transactions WHERE user_id = $1 AND type <> 'INITIAL_BALANCE'", userId);

/** An application that ended in an offer, written as the selection writes it (recruitment.test.ts walks the whole way). */
async function offered(userId: string, vacancyCode = "karvonsoy-frontend-junior", total = 90) {
  const id = randomUUID();
  const outcome = { ruleVersion: 1, result: "JOB", total, parts: [], weak: [], weakSkills: ["git-workflow"], offered: vacancyCode };
  await sql("INSERT INTO job_applications (id, user_id, vacancy_code, state, attempt, resume, outcome, submitted_at, decided_at, updated_at) VALUES ($1, $2, $3, 'OFFER_PENDING', 1, '{}', $4, now(), now(), now())", [id, userId, vacancyCode, JSON.stringify(outcome)]);
  return id;
}
const offer = (client: ApiClient, id: string) => ok<Offer>(client, "GET", `/applications/${id}/offer`);
async function employee(vacancyCode?: string) {
  const registered = await registeredClient(baseUrl, "work");
  const id = await offered(registered.userId, vacancyCode);
  await offer(registered.client, id);
  await ok(registered.client, "POST", `/applications/${id}/offer/accept`);
  return { ...registered, id };
}
const right = ({ ask }: Question) => (ask.type === "choose" || ask.type === "order" ? ask.answer : 0);
const answersFor = (step: string, company: string) => questionsOf(step, dayOf(company)).map((q) => ({ code: q.code, value: right(q) }));
const step = (client: ApiClient, code: string, answers?: unknown) => send<Employment>(client, "POST", "/employment/first-day", { step: code, ...(answers ? { answers } : {}) });

describe("an offer", () => {
  it("shows everything one agrees to, and its time runs from the first look", async () => {
    const { client, userId } = await registeredClient(baseUrl, "work");
    const id = await offered(userId);
    const all = await Promise.all(Array.from({ length: 4 }, () => offer(client, id)));
    expect(new Set(all.map((o) => o.expiresAt)).size).toBe(1);
    const [view] = all;
    expect(view).toMatchObject({ state: "OPEN", fictional: true, employer: null, probationSprints: 2, people: { hr: { name: "Dilnoza" }, lead: { name: "Nargiza" }, mentor: { name: "Jasur" } }, negotiation: { step: 50, asked: null } });
    for (const list of [view!.duties, view!.benefits, view!.conditions, view!.people.colleagues]) expect(list.length).toBeGreaterThan(1);
    expect(view!.pay).toBe(view!.band.min);
    const days = (new Date(view!.expiresAt).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);
    client.language = "ru";
    expect((await offer(client, id)).title).toMatch(/[а-яё]/i);
  });

  it("is nobody else's business, and exists only where the selection made one", async () => {
    const [{ userId }, other] = [await registeredClient(baseUrl, "work"), await registeredClient(baseUrl, "work")];
    const id = await offered(userId);
    for (const [method, path, body] of [["GET", ""], ["POST", "/negotiate", { pay: 1000 }], ["POST", "/accept"], ["POST", "/decline"]] as const) {
      expect((await send(other.client, method, `/applications/${id}/offer${path}`, body)).status, path).toBe(404);
      expect([401, 403]).toContain((await new ApiClient(baseUrl).request(method, `/applications/${id}/offer${path}`, body)).status);
    }
    expect(await count("job_offers WHERE application_id = $1", id)).toBe(0);
    const mine = randomUUID();
    await sql("INSERT INTO job_applications (id, user_id, vacancy_code, state, attempt, updated_at) VALUES ($1, $2, 'karvonsoy-frontend-junior', 'DRAFT', 1, now())", [mine, other.userId]);
    expect((await send(other.client, "POST", `/applications/${mine}/offer/accept`)).status).toBe(404);
    expect((await ok<Employment>(other.client, "GET", "/employment")).job).toBeNull();
  });

  it("can be talked about once, by the records and not by the wish", async () => {
    const { client, userId } = await registeredClient(baseUrl, "work");
    const id = await offered(userId);
    const { band } = await offer(client, id);
    for (const pay of [band.min, band.max + 50, band.min + 1]) expect((await send(client, "POST", `/applications/${id}/offer/negotiate`, { pay })).status, String(pay)).toBe(400);
    expect((await send(client, "POST", `/applications/${id}/offer/negotiate`, { pay: band.max, arguments: ["SKILLS"] })).status).toBe(400);
    const both = await Promise.all([1, 2].map(() => send<Offer>(client, "POST", `/applications/${id}/offer/negotiate`, { pay: band.max })));
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(both.find((r) => r.status === 409)!.error?.code).toBe("ALREADY_NEGOTIATED");
    const after = await offer(client, id);
    // The result of 90 speaks for more, skills and projects are missing: half of a third of the band, in steps of 50.
    expect(after.negotiation).toMatchObject({ asked: band.max, answered: after.pay, arguments: [{ code: "RESULT", shown: true }, { code: "SKILLS", shown: false }, { code: "PROJECT", shown: false }] });
    const most = Math.floor((band.min + (band.max - band.min) / 3) / 50) * 50;
    expect(after.pay).toBe(Math.max(band.min, Math.floor((band.min + (most - band.min) / 2) / 50) * 50));
    await ok(client, "POST", `/applications/${id}/offer/accept`);
    expect((await ok<Employment>(client, "GET", "/employment")).job!.pay).toBe(after.pay);
  });

  it("costs nothing when it is declined: the same company can be asked again at once", async () => {
    const { client, userId } = await registeredClient(baseUrl, "work");
    const id = await offered(userId);
    // Declined without ever having looked at it.
    expect((await ok<Offer>(client, "POST", `/applications/${id}/offer/decline`)).state).toBe("DECLINED");
    expect((await ok<Offer>(client, "POST", `/applications/${id}/offer/decline`)).state).toBe("DECLINED");
    expect((await send(client, "POST", `/applications/${id}/offer/accept`)).error?.code).toBe("OFFER_CLOSED");
    expect(await ok(client, "GET", `/applications/${id}`)).toMatchObject({ state: "OFFER_DECLINED", canApplyAt: null });
    expect(await ok(client, "POST", "/applications", { vacancyCode: "karvonsoy-frontend-junior" })).toMatchObject({ state: "DRAFT", attempt: 2 });
    expect(await moved(userId)).toBe(0);
    expect(await count("employment_contracts WHERE user_id = $1", userId)).toBe(0);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'OFFER_DECLINED'", userId)).toBe(1);
  });

  it("is over after seven days, which costs nothing either", async () => {
    const { client, userId } = await registeredClient(baseUrl, "work");
    const id = await offered(userId);
    await offer(client, id);
    await sql("UPDATE job_offers SET expires_at = now() - interval '1 minute' WHERE application_id = $1", [id]);
    expect((await send(client, "POST", `/applications/${id}/offer/accept`)).error?.code).toBe("OFFER_CLOSED");
    expect((await offer(client, id)).state).toBe("EXPIRED");
    expect(await ok(client, "GET", `/applications/${id}`)).toMatchObject({ state: "OFFER_DECLINED", canApplyAt: null });
    expect(await count("notifications WHERE user_id = $1 AND type = 'OFFER_EXPIRED'", userId)).toBe(1);
  });
});

describe("a contract", () => {
  it("begins once, however often one accepts", async () => {
    const { client, userId } = await registeredClient(baseUrl, "work");
    const id = await offered(userId, "ishnavis-backend-junior");
    const all = await Promise.all(Array.from({ length: 5 }, () => send(client, "POST", `/applications/${id}/offer/accept`)));
    expect(all.map((r) => r.status)).toEqual(Array(5).fill(200));
    expect(await count("employment_contracts WHERE user_id = $1", userId)).toBe(1);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'EMPLOYMENT_STARTED'", userId)).toBe(1);
    expect(await count("notifications WHERE user_id = $1 AND type = 'EMPLOYMENT_STARTED'", userId)).toBe(1);
    const { job, fictional } = await ok<Employment>(client, "GET", "/employment");
    expect(fictional).toBe(true);
    expect(job).toMatchObject({ state: "PROBATION", company: { code: "ishnavis" }, mentor: null, firstDay: { now: "enter-building", questions: [] } });
    // What comes later is not told yet.
    expect(job!.firstDay.steps.slice(1).every((s) => s.talk.length + s.sections.length === 0 && s.task === null)).toBe(true);
    expect((await sql<{ mentor_code: string }>("SELECT mentor_code FROM employment_contracts WHERE user_id = $1", [userId]))[0]!.mentor_code).toBe("timur");
    expect((await client.get<{ status: string; level: string }>("/career-identity")).body.data).toMatchObject({ status: "EMPLOYED", level: "JUNIOR" });
  });

  it("is the only one, even when two offers are accepted at the same moment", async () => {
    for (let round = 0; round < 5; round++) {
      const { client, userId } = await registeredClient(baseUrl, "work");
      const ids = [await offered(userId, "karvonsoy-frontend-junior"), await offered(userId, "tangachi-fullstack-junior")];
      const both = await Promise.all(ids.map((id) => send(client, "POST", `/applications/${id}/offer/accept`)));
      expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(both.find((r) => r.status === 409)!.error?.code).toBe("ALREADY_EMPLOYED");
      expect(await count("employment_contracts WHERE user_id = $1 AND state <> 'ENDED'", userId)).toBe(1);
      // The other offer is still open and names what stands in its way.
      const open = await offer(client, ids[both.findIndex((r) => r.status === 409)]!);
      expect(open.state).toBe("OPEN");
      expect(open.employer).toBeTruthy();
    }
  });

  it("cannot be doubled in the database itself", async () => {
    const { userId } = await employee();
    const second = await offered(userId, "ishnavis-frontend-junior");
    await sql("INSERT INTO job_offers (application_id, vacancy_code, terms, pay, ticket_bonus, expires_at) VALUES ($1, 'ishnavis-frontend-junior', '{}', 100, 0, now())", [second]);
    await expect(sql("INSERT INTO employment_contracts (id, user_id, company_code, application_id, kind, level, pay, ticket_bonus, probation_sprints, mentor_code) VALUES ($1, $2, 'ishnavis', $3, 'JOB', 'JUNIOR', 100, 0, 2, 'timur')", [randomUUID(), userId, second])).rejects.toThrow(/employment_contracts_one_running/);
    await expect(sql("UPDATE employment_contracts SET state = 'ENDED' WHERE user_id = $1", [userId])).rejects.toThrow(/employment_contracts_ended_check/);
  });

  it("ends when one resigns, at no cost, and leaves the way open", async () => {
    const { client, userId } = await employee();
    expect((await send(client, "POST", "/applications", { vacancyCode: "karvonsoy-fullstack-junior" })).error?.code).toBe("ALREADY_EMPLOYED");
    expect((await send(client, "POST", "/applications", { vacancyCode: "ishnavis-frontend-junior" })).status).toBe(200);
    expect(await ok(client, "GET", "/applications/standing/karvonsoy-fullstack-junior")).toMatchObject({ worksHere: true });
    const both = await Promise.all([1, 2].map(() => send<Employment>(client, "POST", "/employment/resign")));
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(both.find((r) => r.status === 409)!.error?.code).toBe("NOT_EMPLOYED");
    expect(await ok<Employment>(client, "GET", "/employment")).toMatchObject({ job: null, past: [{ company: { code: "karvonsoy" }, endReason: "RESIGNED", onboarded: false }] });
    expect((await client.get<{ status: string }>("/career-identity")).body.data!.status).toBe("UNEMPLOYED");
    expect((await step(client, "enter-building")).error?.code).toBe("NOT_EMPLOYED");
    expect(await ok(client, "POST", "/applications", { vacancyCode: "karvonsoy-frontend-junior" })).toMatchObject({ state: "DRAFT", attempt: 2 });
    expect(await moved(userId)).toBe(0);
  });
});

describe("the first working day", () => {
  it.each(["karvonsoy-frontend-junior", "ishnavis-backend-junior", "tangachi-fullstack-junior"])("goes step by step at %s and is kept", async (vacancy) => {
    const { client, userId } = await employee(vacancy);
    const company = vacancy.split("-")[0]!;
    expect((await step(client, "meet-mentor")).error?.code).toBe("ONBOARDING_ORDER");
    for (const [i, code] of ONBOARDING_STEPS.entries()) {
      const { job } = await ok<Employment>(client, "GET", "/employment");
      expect(job!.firstDay.now).toBe(code);
      const answers = answersFor(code, company);
      expect(job!.firstDay.questions.map((q) => q.code)).toEqual(answers.map((a) => a.code));
      const now = job!.firstDay.steps[i]!;
      if (i > 0) expect(now.talk.length + now.sections.length, code).toBeGreaterThan(0);
      if (code === "first-task") expect(now.task?.title).toBeTruthy();
      expect(job!.mentor === null, code).toBe(i <= ONBOARDING_STEPS.indexOf("meet-mentor"));
      if (answers.length > 0) {
        expect((await step(client, code)).error?.code).toBe("ANSWERS_INCOMPLETE");
        const slip = answers.map((a, n) => (n === answers.length - 1 && typeof a.value === "number" ? { ...a, value: (a.value + 1) % 3 } : a));
        const missed = await step(client, code, slip);
        expect(missed.data).toMatchObject({ wrong: [slip.at(-1)!.code], job: { firstDay: { now: code } } });
      }
      const done = await step(client, code, answers.length > 0 ? answers : undefined);
      expect(done.status, `${code}: ${JSON.stringify(done.error)}`).toBe(200);
      expect(done.data.wrong).toBeUndefined();
      // The same step a second time changes nothing.
      expect((await step(client, code)).data.job!.firstDay.now).toBe(ONBOARDING_STEPS[i + 1] ?? null);
    }
    const { job } = await ok<Employment>(client, "GET", "/employment");
    expect(job!.onboardedAt).not.toBeNull();
    // Probation goes on: it is counted in sprints, not in days.
    expect(job!.state).toBe("PROBATION");
    expect(job!.mentor!.topics.length).toBeGreaterThan(4);
    expect(job!.mentor!.learn[0]).toMatchObject({ code: "git-workflow" });
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'ONBOARDING_COMPLETED'", userId)).toBe(1);
    expect(await count("onboarding_progress p JOIN employment_contracts c ON c.id = p.contract_id WHERE c.user_id = $1", userId)).toBe(10);
  });

  it("counts a step once when it arrives several times, and refuses unknown ones", async () => {
    const { client, userId } = await employee();
    const all = await Promise.all(Array.from({ length: 4 }, () => step(client, "enter-building")));
    expect(all.map((r) => r.status)).toEqual([200, 200, 200, 200]);
    expect(await count("onboarding_progress p JOIN employment_contracts c ON c.id = p.contract_id WHERE c.user_id = $1", userId)).toBe(1);
    expect((await step(client, "drink-tea")).status).toBe(400);
    expect((await new ApiClient(baseUrl).get("/employment")).status).toBe(401);
  });

  it("pays the tutorial's last reward once, and only when it was really finished", async () => {
    const { client, userId } = await registeredClient(baseUrl, "work");
    for (const { code, steps } of TUTORIAL.slice(0, TUTORIAL.findIndex((m) => m.code === "first-offer"))) await sql("INSERT INTO tutorial_progress (user_id, mission, status, step, updated_at, completed_at) VALUES ($1, $2, 'COMPLETED', $3, now(), now()) ON CONFLICT (user_id, mission) DO UPDATE SET status = 'COMPLETED', step = $3, completed_at = now()", [userId, code, steps.length]);
    const claim = (mission: string, name: string) => client.post<{ paid: number }>(`/tutorial/missions/${mission}/steps`, { step: name });
    const id = await offered(userId);
    expect((await claim("first-offer", "answer-offer")).body.error?.code).toBe("TUTORIAL_NOT_PROVEN");
    await ok(client, "POST", `/applications/${id}/offer/accept`);
    expect((await claim("first-offer", "answer-offer")).body.data!.paid).toBe(0);
    expect((await claim("first-working-day", "finish-onboarding")).body.error?.code).toBe("TUTORIAL_NOT_PROVEN");
    for (const code of ONBOARDING_STEPS) expect((await step(client, code, answersFor(code, "karvonsoy"))).status).toBe(200);
    const paid = await Promise.all([1, 2, 3].map(() => claim("first-working-day", "finish-onboarding")));
    expect(paid.map((p) => p.body.data?.paid ?? 0).sort()).toEqual([0, 0, 250]);
    expect(await moved(userId)).toBe(1);
  });
});

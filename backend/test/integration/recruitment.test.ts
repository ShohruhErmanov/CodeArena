import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { TUTORIAL, CAREER_QUIZ } from "../../src/config/tutorial.js";
import { findQuestion, TASKS } from "../../src/modules/recruitment/content/index.js";
import type { Question } from "../../src/modules/recruitment/content/types.js";
import { solutionOf } from "../unit/recruitment-solutions.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";
import { passBeginner } from "./progression.js";

const baseUrl = inject("baseUrl");

interface Current {
  type: "questions" | "task";
  questions?: { code: string }[];
  title?: string; part?: number; parts?: string[]; current?: { starter: string; requirements: { id: string }[] }; submissions?: { passed: string[]; score: number }[]; left?: number; hint?: string | null; hintCost?: number | null;
}
interface Stage { kind: string; state: string; score: number | null; person: { name: string } | null; skills?: { skill: string; right: number; asked: number }[] }
interface Application {
  id: string; state: string; attempt: number; letter: string; fictional: boolean; stages: Stage[]; current: Current | null; canStart: boolean; canWithdraw: boolean; canApplyAt: string | null; codeError?: string | null;
  standing: { missing: string[]; eligibility: { eligible: boolean; needed: number; covered: number; skills: { code: string; proof: string | null; tracks: string[] }[] } } | null;
  resume: { content: { objective: string }; facts: { skills: { code: string }[] } } | null;
  outcome: { result: string; total: number; weakSkills: { code: string }[]; internship: { code: string } | null } | null;
}

const CV = { objective: "I build small, careful web applications and want to learn in a team.", skills: ["javascript"], education: [{ place: "Tashkent", subject: "Informatics", from: 2022, to: 2026 }], experience: [], languages: [{ name: "Uzbek", level: "NATIVE" }], githubUrl: "https://github.com/someone", portfolioUrl: "" };
const KEYS = /"(answer|answers|points|cases|expect|checks|evidence|unproven)"/;

/** Every reply is searched for keys, whatever the test looks at. */
async function send(client: ApiClient, method: string, path: string, body?: unknown) {
  const response = await client.request<Application>(method, path, body);
  expect(JSON.stringify(response.body), `${method} ${path}`).not.toMatch(KEYS);
  return { status: response.status, data: response.body.data!, error: response.body.error as { code: string; message: string; details?: Record<string, unknown> } | undefined };
}
async function ok(client: ApiClient, method: string, path: string, body?: unknown) {
  const { status, data, error } = await send(client, method, path, body);
  expect(status, `${method} ${path}: ${JSON.stringify(error)}`).toBe(200);
  return data;
}

async function applicant(...skills: string[]) {
  const registered = await registeredClient(baseUrl, "hire");
  for (const code of skills) await learn(registered.userId, code);
  expect((await registered.client.put("/resume", CV)).status).toBe(200);
  return registered;
}
/** A verified skill, written as the assessments write it. */
const learn = (userId: string, code: string) => sql("INSERT INTO developer_skills (id, user_id, skill_id, level, verified_at, updated_at) SELECT $1, $2, id, 'BEGINNER', now(), now() FROM skills WHERE code = $3", [randomUUID(), userId, code]);
const open = (client: ApiClient, vacancyCode: string) => ok(client, "POST", "/applications", { vacancyCode });
async function sent(client: ApiClient, vacancyCode: string) {
  const { id } = await open(client, vacancyCode);
  return ok(client, "POST", `/applications/${id}/submit`);
}

const right = ({ ask }: Question) => (ask.type === "say" ? ask.options.findIndex((o) => o.points === 2) : ask.type === "line" ? ask.answer[0]! : ask.answer);
const wrong = ({ ask }: Question) => (ask.type === "say" ? ask.options.findIndex((o) => o.points === 0) : ask.type === "line" ? [...Array(ask.code.split("\n").length).keys()].find((i) => !ask.answer.includes(i))! : ask.type === "choose" ? (ask.answer + 1) % ask.options.length : ask.answer.map((_, i) => ask.answer[(i + 1) % ask.answer.length]!));
const answers = ({ current }: Application, how = right) => ({ answers: current!.questions!.map(({ code }) => ({ code, value: how(findQuestion(code)!) })) });
/** Starts the next talk and answers it. */
async function talk(client: ApiClient, id: string, how = right) {
  const started = await ok(client, "POST", `/applications/${id}/stage/start`);
  return ok(client, "POST", `/applications/${id}/stage/answers`, answers(started, how));
}
async function code(client: ApiClient, id: string, hint = false) {
  let view = await ok(client, "POST", `/applications/${id}/stage/start`);
  const task = TASKS.find((t) => t.title.en === view.current!.title)!;
  for (const [part] of task.parts.entries()) {
    if (hint) await ok(client, "POST", `/applications/${id}/stage/hint`, { part });
    view = await ok(client, "POST", `/applications/${id}/stage/submissions`, { part, code: solutionOf(task.code, task.kind, part) });
    expect(view.current!.submissions!.at(-1), `${task.code} ${part}: ${view.codeError}`).toMatchObject({ score: 100 });
    view = await ok(client, "POST", `/applications/${id}/stage/next`, { part });
  }
  return view;
}

describe("the CV", () => {
  it("needs a session, keeps what was written, and refuses what only the records may say", async () => {
    expect((await new ApiClient(baseUrl).get("/resume")).status).toBe(401);
    const { client, userId } = await registeredClient(baseUrl, "hire");
    type Resume = { content: typeof CV | null; version: number; missing: string[]; facts: { skills: { code: string }[]; name: string }; skillOptions: unknown[] };
    const empty = (await client.get<Resume>("/resume")).body.data!;
    expect(empty).toMatchObject({ content: null, version: 0, missing: ["OBJECTIVE", "SKILL", "LANGUAGE"] });
    const saved = (await client.put<Resume>("/resume", CV)).body.data!;
    expect(saved).toMatchObject({ version: 1, missing: [], content: { ...CV, portfolioUrl: null } });
    await learn(userId, "javascript");
    expect((await client.get<Resume>("/resume")).body.data!.facts.skills.map((s) => s.code)).toEqual(["javascript"]);
    for (const bad of [{ facts: {} }, { certificates: ["Senior"] }, { skills: ["telepathy"] }, { githubUrl: "https://example.com/x" }, { portfolioUrl: "javascript:alert(1)" }, { languages: [{ name: "Uzbek", level: "GOD" }] }, { education: [{ place: "Tashkent", subject: "", from: 2026, to: 2020 }] }, { objective: "x".repeat(601) }]) {
      const response = await client.put("/resume", { ...CV, ...bad });
      expect([response.status, response.body.error?.code], JSON.stringify(bad)).toEqual([400, "VALIDATION_FAILED"]);
    }
  });
});

describe("applying", () => {
  it("needs a session and the CSRF header, and a vacancy that exists", async () => {
    const anonymous = new ApiClient(baseUrl);
    for (const path of ["/applications", "/applications/standing/karvonsoy-frontend-junior", `/applications/${randomUUID()}`]) expect((await anonymous.get(path)).status, path).toBe(401);
    const { client } = await registeredClient(baseUrl, "hire");
    expect((await client.post("/applications", { vacancyCode: "karvonsoy-frontend-junior" }, { csrf: false })).body.error?.code).toBe("CSRF_HEADER_MISSING");
    expect((await send(client, "POST", "/applications", { vacancyCode: "nothing" })).status).toBe(404);
    expect((await send(client, "GET", "/applications/not-an-id")).status).toBe(400);
  });

  it("explains what is missing and keeps the draft", async () => {
    const { client, userId } = await registeredClient(baseUrl, "hire");
    const drafts = await Promise.all(Array.from({ length: 5 }, () => open(client, "karvonsoy-frontend-junior")));
    expect(new Set(drafts.map((d) => d.id)).size).toBe(1);
    const { id } = drafts[0]!;
    await ok(client, "PUT", `/applications/${id}/letter`, { letter: "Hello" });
    expect((await send(client, "POST", `/applications/${id}/submit`)).error).toMatchObject({ code: "RESUME_INCOMPLETE", details: { missing: ["OBJECTIVE", "SKILL", "LANGUAGE"] } });
    await client.put("/resume", CV);
    await learn(userId, "javascript");
    const refused = await send(client, "POST", `/applications/${id}/submit`);
    expect(refused).toMatchObject({ status: 409, error: { code: "NOT_ELIGIBLE", details: { eligible: false, needed: 2, covered: 1 } } });
    const view = await ok(client, "GET", `/applications/${id}`);
    expect(view).toMatchObject({ state: "DRAFT", letter: "Hello", canWithdraw: true, canStart: false, resume: null });
    expect(view.standing!.eligibility.skills).toContainEqual(expect.objectContaining({ code: "html-css", proof: null, tracks: ["HTML", "CSS"] }));
    await learn(userId, "html-css");
    expect((await ok(client, "POST", `/applications/${id}/submit`)).state).toBe("SUBMITTED");
    client.language = "uz";
    expect((await send(client, "PUT", `/applications/${id}/letter`, { letter: "Later" })).error?.message).toBe("Arizaning hozirgi bosqichida buni qilib boʻlmaydi");
  });

  it("is counted once however often it is sent, and lets nobody else near it", async () => {
    const [{ client, userId }, other] = [await applicant("html-css", "javascript"), await applicant("html-css", "javascript")];
    const { id } = await open(client, "karvonsoy-frontend-junior");
    const all = await Promise.all(Array.from({ length: 5 }, () => send(client, "POST", `/applications/${id}/submit`)));
    expect(all.map((r) => r.status)).toEqual(Array(5).fill(200));
    const count = async (table: string, column: string, value: string) => Number((await sql<{ n: string }>(`SELECT count(*) AS n FROM ${table} WHERE ${column} = $1`, [value]))[0]!.n);
    expect(await count("application_stages", "application_id", id)).toBe(3);
    expect(Number((await sql<{ n: string }>("SELECT count(*) AS n FROM audit_logs WHERE entity_id = $1 AND action = 'APPLICATION_SUBMITTED'", [id]))[0]!.n)).toBe(1);
    expect(Number((await sql<{ n: string }>("SELECT count(*) AS n FROM notifications WHERE user_id = $1 AND type = 'APPLICATION_SENT'", [userId]))[0]!.n)).toBe(1);
    const requests: [string, string, unknown?][] = [["GET", ""], ["PUT", "/letter", { letter: "x" }], ["POST", "/submit"], ["POST", "/withdraw"], ["POST", "/stage/start"], ["POST", "/stage/answers", { answers: [{ code: "x", value: 0 }] }], ["POST", "/stage/submissions", { part: 0, code: "x" }], ["POST", "/stage/hint", { part: 0 }], ["POST", "/stage/next", { part: 0 }]];
    for (const [method, path, body] of requests) expect((await send(other.client, method, `/applications/${id}${path}`, body)).status, path).toBe(404);
    expect((await ok(client, "GET", `/applications/${id}`)).state).toBe("SUBMITTED");
  });
});

describe("the selection", () => {
  it("leads a good applicant to an offer, and the tutorial believes only the records", async () => {
    const { client, userId } = await registeredClient(baseUrl, "hire");
    // The first two skills are earned as everybody earns them.
    for (const skill of ["html-css", "javascript"]) await passBeginner(client, skill);
    for (const { code: mission, steps } of TUTORIAL.filter((m) => m.phase === 1)) for (const step of steps) if (mission === "first-lesson") await client.post("/tutorial/missions/first-lesson/skip"); else expect((await client.post(`/tutorial/missions/${mission}/steps`, { step, ...(step === "quiz" ? { answers: CAREER_QUIZ.map((q) => q.answer) } : {}) })).status).toBe(200);
    const claim = async (mission: string, step: string) => {
      const before = (await client.get<{ current: string; ready: boolean }>("/tutorial")).body.data!;
      expect(before).toMatchObject({ current: mission, ready: true });
      return (await client.post<{ paid: number }>(`/tutorial/missions/${mission}/steps`, { step })).body.data!.paid;
    };
    expect(await claim("prove-skills", "prove-skill")).toBe(0);
    expect(await claim("prove-skills", "prove-second-skill")).toBe(0);
    expect((await client.post("/tutorial/missions/prepare-application/steps", { step: "write-cv" })).body.error?.code).toBe("TUTORIAL_NOT_PROVEN");
    await client.put("/resume", CV);
    expect(await claim("prepare-application", "write-cv")).toBe(250);
    expect((await client.get<{ ready: boolean }>("/tutorial")).body.data!.ready).toBe(false);

    const { id } = await sent(client, "karvonsoy-frontend-junior");
    expect(await claim("apply", "submit-application")).toBe(250);
    expect((await send(client, "POST", `/applications/${id}/stage/answers`, { answers: [{ code: "x", value: 0 }] })).error?.code).toBe("STAGE_NOT_STARTED");
    const screening = await ok(client, "POST", `/applications/${id}/stage/start`);
    expect(screening).toMatchObject({ state: "UNDER_REVIEW", fictional: true, current: { type: "questions" } });
    expect(screening.stages[0]!.person?.name).toBe("Dilnoza");
    // The same questions after a reload.
    expect((await ok(client, "POST", `/applications/${id}/stage/start`)).current).toEqual(screening.current);
    for (const body of [{ answers: answers(screening).answers.slice(1) }, { answers: answers(screening).answers.map((a) => ({ ...a, value: 9 })) }, { answers: answers(screening).answers, score: 100 }]) expect((await send(client, "POST", `/applications/${id}/stage/answers`, body)).status).toBe(400);
    expect((await send(client, "POST", `/applications/${id}/stage/submissions`, { part: 0, code: "x" })).error?.code).toBe("STAGE_WRONG_KIND");
    const several = await Promise.all(Array.from({ length: 4 }, () => send(client, "POST", `/applications/${id}/stage/answers`, answers(screening))));
    expect(several.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);

    let view = await ok(client, "GET", `/applications/${id}`);
    expect(view).toMatchObject({ state: "ASSESSMENT_REQUIRED", canStart: true, current: null });
    expect(view.stages[0]).toMatchObject({ state: "COMPLETED", score: 100 });
    view = await code(client, id);
    expect(view.state).toBe("INTERVIEW_SCHEDULED");
    expect(await claim("first-assessment", "finish-assessment")).toBe(0);
    view = await talk(client, id);
    expect(view).toMatchObject({ state: "OFFER_PENDING", outcome: { result: "JOB", total: 100, internship: null }, canWithdraw: false, canStart: false });
    expect(view.stages[2]!.skills!.reduce((sum, s) => sum + s.asked, 0)).toBe(10);
    expect(await claim("interview", "finish-interview")).toBe(0);

    // The CV was sent as it was.
    await client.put("/resume", { ...CV, objective: "Something quite different from what was sent before." });
    expect((await ok(client, "GET", `/applications/${id}`)).resume).toMatchObject({ content: { objective: CV.objective }, facts: { skills: [{ code: "html-css" }, { code: "javascript" }] } });
    expect((await open(client, "karvonsoy-frontend-junior")).id).toBe(id);
    const types = (await sql<{ type: string }>("SELECT type FROM notifications WHERE user_id = $1 AND type LIKE 'APPLICATION%' ORDER BY created_at", [userId])).map((n) => n.type);
    expect(types).toEqual(["APPLICATION_SENT", "APPLICATION_SHORTLISTED", "APPLICATION_OFFER"]);
    const actions = (await sql<{ action: string }>("SELECT action FROM audit_logs WHERE entity_id = $1 ORDER BY created_at", [id])).map((a) => a.action);
    expect(actions).toEqual(["APPLICATION_SUBMITTED", ...Array(3).fill("APPLICATION_STAGE_COMPLETED"), "APPLICATION_DECIDED"]);
  });

  it("ends after a poor first talk, says why, and opens again a day later with other questions", async () => {
    const { client, userId } = await applicant("html-css", "javascript");
    const { id } = await sent(client, "karvonsoy-frontend-junior");
    const first = await ok(client, "POST", `/applications/${id}/stage/start`);
    const view = await ok(client, "POST", `/applications/${id}/stage/answers`, answers(first, wrong));
    expect(view).toMatchObject({ state: "REJECTED", outcome: { result: "REJECTED", total: 0 }, canStart: false, canWithdraw: false });
    // The one required skill without evidence is named.
    expect(view.outcome!.weakSkills.map((s) => s.code)).toEqual(["git-workflow"]);
    expect(new Date(view.canApplyAt!).getTime()).toBeGreaterThan(Date.now() + 23 * 3_600_000);
    expect((await send(client, "POST", "/applications", { vacancyCode: "karvonsoy-frontend-junior" })).error).toMatchObject({ code: "REAPPLY_TOO_EARLY", details: { until: view.canApplyAt } });
    expect((await send(client, "POST", `/applications/${id}/withdraw`)).error?.code).toBe("APPLICATION_WRONG_STATE");
    // Another vacancy is not affected.
    expect((await open(client, "ishnavis-frontend-junior")).state).toBe("DRAFT");

    await learn(userId, "git-workflow");
    const again = await sent(client, "karvonsoy-frontend-junior");
    expect(again.attempt).toBe(2);
    const second = await ok(client, "POST", `/applications/${again.id}/stage/start`);
    const old = new Set(first.current!.questions!.map((q) => q.code));
    // Eight questions, five a time: the three new ones are among them.
    expect(second.current!.questions!.filter((q) => !old.has(q.code))).toHaveLength(3);
  });

  it("refuses weak work at the end, with three attempts and no word about what was expected", async () => {
    const { client } = await applicant("html-css", "javascript");
    const { id } = await sent(client, "karvonsoy-frontend-junior");
    await talk(client, id);
    await ok(client, "POST", `/applications/${id}/stage/start`);
    expect((await send(client, "POST", `/applications/${id}/stage/next`, { part: 0 })).error?.code).toBe("SUBMISSION_REQUIRED");
    expect((await send(client, "POST", `/applications/${id}/stage/hint`, { part: 0 })).error?.code).toBe("STAGE_WRONG_KIND");
    expect((await send(client, "POST", `/applications/${id}/stage/submissions`, { part: 1, code: "x" })).error).toMatchObject({ code: "STAGE_WRONG_PART", details: { part: 0 } });
    client.language = "uz";
    const broken = await ok(client, "POST", `/applications/${id}/stage/submissions`, { part: 0, code: "const = 1;" });
    expect(broken.codeError).toMatch(/sintaksis/i);
    client.language = null;
    for (let i = 0; i < 2; i++) {
      const tried = await ok(client, "POST", `/applications/${id}/stage/submissions`, { part: 0, code: "// nothing yet" });
      expect(tried).toMatchObject({ codeError: null, current: { left: 1 - i } });
    }
    expect((await send(client, "POST", `/applications/${id}/stage/submissions`, { part: 0, code: "// more" })).error?.code).toBe("NO_ATTEMPTS_LEFT");
    await ok(client, "POST", `/applications/${id}/stage/next`, { part: 0 });
    const view = await talk(client, id, wrong);
    expect(view).toMatchObject({ state: "REJECTED", outcome: { result: "REJECTED" } });
    expect(view.outcome!.weakSkills.map((s) => s.code)).toEqual(expect.arrayContaining(["javascript", "git-workflow"]));
  });

  it("offers an internship where the work is good and the talk was not", async () => {
    const { client } = await applicant("html-css", "javascript");
    const { id } = await sent(client, "karvonsoy-frontend-junior");
    await talk(client, id);
    await code(client, id);
    expect(await talk(client, id, wrong)).toMatchObject({ state: "OFFER_PENDING", outcome: { result: "INTERNSHIP", internship: { code: "karvonsoy-frontend-intern" } } });
  });

  it("goes through a pairing session, whose hints cost points", async () => {
    const { client } = await applicant("nodejs", "rest-api-design");
    const { id } = await sent(client, "ishnavis-backend-junior");
    await talk(client, id);
    await code(client, id);
    const view = await code(client, id, true);
    expect(view.state).toBe("INTERVIEW_SCHEDULED");
    expect(view.stages[2]).toMatchObject({ kind: "PAIRING", state: "COMPLETED", score: 85 });
    expect(await talk(client, id)).toMatchObject({ state: "OFFER_PENDING", outcome: { result: "JOB", total: 98 } });
  });

  it("has two parts for full-stack, and a last talk at Tangachi with somebody of another team", async () => {
    const { client } = await applicant("html-css", "javascript", "nodejs", "sql-fundamentals");
    const { id } = await sent(client, "tangachi-fullstack-junior");
    await talk(client, id);
    await code(client, id);
    const technical = await talk(client, id);
    expect(technical).toMatchObject({ state: "INTERVIEW_SCHEDULED", canStart: true });
    expect(technical.stages[3]!.person?.name).toBe("Gulnora");
    expect(await talk(client, id)).toMatchObject({ state: "OFFER_PENDING", outcome: { result: "JOB" } });
  });

  it("can be left at any time; a draft costs no waiting, a sent application a day", async () => {
    const { client } = await applicant("html-css", "javascript");
    const draft = await open(client, "karvonsoy-frontend-junior");
    expect(await ok(client, "POST", `/applications/${draft.id}/withdraw`)).toMatchObject({ state: "WITHDRAWN", canApplyAt: null });
    const { id } = await sent(client, "karvonsoy-frontend-junior");
    await ok(client, "POST", `/applications/${id}/stage/start`);
    const left = await ok(client, "POST", `/applications/${id}/withdraw`);
    expect(left).toMatchObject({ state: "WITHDRAWN", current: null, canStart: false });
    expect(left.canApplyAt).not.toBeNull();
    expect((await ok(client, "POST", `/applications/${id}/withdraw`)).state).toBe("WITHDRAWN");
    expect((await send(client, "POST", `/applications/${id}/stage/start`)).error?.code).toBe("APPLICATION_WRONG_STATE");
    const list = (await client.get<{ applications: { attempt: number }[] }>("/applications")).body.data!.applications;
    expect(list.map((a) => a.attempt)).toEqual([2, 1]);
  });

  it("speaks the reader's language", async () => {
    const { client } = await applicant("html-css");
    const { id } = await sent(client, "karvonsoy-frontend-intern");
    client.language = "ru";
    const view = await ok(client, "POST", `/applications/${id}/stage/start`);
    for (const { text } of view.current!.questions as unknown as { text: string }[]) expect(text).toMatch(/[а-яё]/i);
  });
});

describe("the database", () => {
  it("itself refuses a second open application and impossible scores", async () => {
    const { client, userId } = await applicant("html-css", "javascript");
    const { id } = await sent(client, "karvonsoy-frontend-junior");
    await expect(sql("INSERT INTO job_applications (id, user_id, vacancy_code, attempt, updated_at) VALUES ($1, $2, 'karvonsoy-frontend-junior', 9, now())", [randomUUID(), userId])).rejects.toThrow(/job_applications_one_open/);
    await expect(sql("UPDATE application_stages SET score = 101 WHERE application_id = $1", [id])).rejects.toThrow(/check/);
    await expect(sql("UPDATE job_applications SET resume = NULL WHERE id = $1", [id])).rejects.toThrow(/job_applications_sent_check/);
  });
});

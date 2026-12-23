import { beforeAll, describe, expect, inject, it } from "vitest";
import { JS_SOLUTIONS } from "../unit/practice-js-solutions.js";
import { SOLUTIONS } from "../unit/practice-solutions.js";
import { registeredClient, type ApiClient } from "./client.js";
import { grantRole, sql } from "./db.js";

/** JavaScript practice end to end: the real API, database and Docker sandbox. */
const baseUrl = inject("baseUrl");
const FIRST = "js-first-output";

interface Challenge {
  code: string;
  state: "LOCKED" | "AVAILABLE" | "COMPLETED";
  prerequisites: Array<{ code: string }>;
}
interface Catalog {
  lessons: Array<{ number: number; track: string | null; title: string; challenges: Challenge[] }>;
}
interface Outcome {
  passed: boolean;
  totalCount: number;
  results: Array<{ id: string; label: string; passed: boolean; message?: string }>;
  xpAwarded: number;
  firstCompletion: boolean;
  alreadyCompleted: boolean;
  totalXp: number;
}

const submitJs = (client: ApiClient, code: string, js: string) => client.post<Outcome>(`/practice/challenges/${code}/submissions`, { html: "", css: "", js });
const catalogOf = async (client: ApiClient) => (await client.get<Catalog>("/practice/lessons")).body.data!;
const stateOf = (catalog: Catalog, code: string) => catalog.lessons.flatMap((l) => l.challenges).find((c) => c.code === code)!.state;
const count = async (table: "practice_submissions" | "practice_completions" | "xp_ledger", userId: string) =>
  (await sql<{ n: number }>(`SELECT count(*)::int AS n FROM ${table} WHERE user_id = $1`, [userId]))[0]!.n;

/** Completes, through the API, every challenge the given JavaScript one depends on. */
async function unlock(client: ApiClient, target: string): Promise<void> {
  const challenges = new Map((await catalogOf(client)).lessons.flatMap((l) => l.challenges).map((c) => [c.code, c]));
  const chain: string[] = [];
  const visit = (code: string) => {
    for (const required of challenges.get(code)!.prerequisites) {
      visit(required.code);
      if (!chain.includes(required.code)) chain.push(required.code);
    }
  };
  visit(target);
  for (const code of chain) {
    if (challenges.get(code)!.state === "COMPLETED") continue;
    const response = await submitJs(client, code, JS_SOLUTIONS[code]!);
    expect(response.body.data?.passed, code).toBe(true);
  }
}

describe("a learner in the JavaScript lessons", () => {
  let client: ApiClient;
  let userId: string;

  beforeAll(async () => {
    ({ client, userId } = await registeredClient(baseUrl, "js"));
  });

  it("finds eighteen JavaScript lessons, with the first challenge open and the rest locked", async () => {
    const catalog = await catalogOf(client);
    const lessons = catalog.lessons.filter((l) => l.track === "JAVASCRIPT");
    expect(lessons.map((l) => l.number)).toEqual(Array.from({ length: 18 }, (_, i) => i + 24));
    expect(lessons.flatMap((l) => l.challenges)).toHaveLength(Object.keys(JS_SOLUTIONS).length);
    const open = lessons.flatMap((l) => l.challenges).filter((c) => c.state !== "LOCKED");
    expect(open).toMatchObject([{ code: FIRST, state: "AVAILABLE", prerequisites: [] }]);
    const refused = await submitJs(client, "js-about-me", JS_SOLUTIONS["js-about-me"]!);
    expect([refused.status, refused.body.error?.code]).toEqual([403, "CHALLENGE_LOCKED"]);
  });

  it("opens the first challenge without any HTML or CSS work, and without hidden test data", async () => {
    const response = await client.get<Record<string, unknown>>(`/practice/challenges/${FIRST}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ environment: "JS_CONSOLE", starterHtml: "", starterCss: "", lesson: { number: 24, track: "JAVASCRIPT" }, state: "AVAILABLE" });
    expect(String(response.body.data!.starterJs)).toContain("// Write your commands below");
    expect(JSON.stringify(response.body.data)).not.toMatch(/"checks"|"cases"|"expect"|"run"|"hint"|"uses"|t\.output/);
  });

  it("records a failed attempt with feedback and no XP", async () => {
    const before = await count("practice_submissions", userId);
    const response = await submitJs(client, FIRST, 'console.log("Hi");');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ passed: false, xpAwarded: 0, firstCompletion: false });
    expect(response.body.data!.results.find((r) => r.id === "hello")!.message).toBe('Line 1 should give "Salom!", but your code gave "Hi".');
    expect(await count("practice_submissions", userId)).toBe(before + 1);
    expect(stateOf(await catalogOf(client), "js-about-me")).toBe("LOCKED");
  });

  it("grants XP once under concurrent submissions, then unlocks the next challenges", async () => {
    const responses = await Promise.all([1, 2, 3].map(() => submitJs(client, FIRST, JS_SOLUTIONS[FIRST]!)));
    const accepted = responses.filter((r) => r.status === 200);
    expect(accepted.length).toBeGreaterThanOrEqual(1);
    expect(accepted.reduce((sum, r) => sum + r.body.data!.xpAwarded, 0)).toBe(10);
    // One sandbox run per learner at a time: the others are refused, not queued or failed.
    for (const refused of responses.filter((r) => r.status !== 200)) expect([refused.status, refused.body.error?.code]).toEqual([503, "RUNNER_BUSY"]);

    const again = await submitJs(client, FIRST, JS_SOLUTIONS[FIRST]!);
    expect(again.body.data).toMatchObject({ passed: true, xpAwarded: 0, firstCompletion: false, alreadyCompleted: true });
    expect(await count("xp_ledger", userId)).toBe(await count("practice_completions", userId));

    const catalog = await catalogOf(client);
    expect(stateOf(catalog, FIRST)).toBe("COMPLETED");
    expect(stateOf(catalog, "js-about-me")).toBe("AVAILABLE");
    expect(stateOf(catalog, "js-profile-variables")).toBe("AVAILABLE");
    expect(stateOf(catalog, "js-order-total")).toBe("LOCKED");
  });

  it("goes from lesson to lesson through JavaScript alone, and opens nothing in the other subjects", async () => {
    await unlock(client, "js-login-check");
    const catalog = await catalogOf(client);
    expect(stateOf(catalog, "js-login-check")).toBe("AVAILABLE");
    expect(stateOf(catalog, "js-sum-range")).toBe("LOCKED");
    const others = catalog.lessons.filter((l) => l.track !== "JAVASCRIPT").flatMap((l) => l.challenges);
    expect(others.filter((c) => c.state !== "LOCKED").map((c) => c.code)).toEqual(["html-first-document", "react-first-component", "node-hello-print", "express-first-server"]);
  });

  it("returns the latest code and stores only the JavaScript", async () => {
    await client.post(`/practice/challenges/${FIRST}/submissions`, { html: "<p>ignored</p>", css: "p{}", js: "let marker = 1;" });
    const response = await client.get<{ latestSubmission: { js: string; html: string; css: string } }>(`/practice/challenges/${FIRST}`);
    expect(response.body.data!.latestSubmission).toMatchObject({ js: "let marker = 1;", html: "", css: "" });
  });

  it("localizes content and feedback", async () => {
    const path = `/practice/challenges/${FIRST}/submissions`;
    const body = { html: "", css: "", js: "console.log(" };
    client.language = "uz";
    const uz = await client.post<Outcome>(path, body);
    expect(uz.body.data!.results.at(-1)).toMatchObject({ label: "Kod sintaksis va ishga tushirish xatolarisiz ishlaydi" });
    expect(uz.body.data!.results.at(-1)!.message).toMatch(/^Kodingizda sintaksis xatosi bor \(1-qator\): SyntaxError/);
    client.language = "ru";
    const ru = await client.post<Outcome>(path, body);
    client.language = null;
    expect(ru.body.data!.results.at(-1)!.message).toMatch(/^В коде синтаксическая ошибка \(строка 1\): SyntaxError/);
  });

  it("rejects JavaScript for an HTML challenge, oversized code and client-side results", async () => {
    const html = await client.post("/practice/challenges/html-first-document/submissions", { ...SOLUTIONS["html-first-document"], js: "alert(1)" });
    expect([html.status, html.body.error?.code]).toEqual([400, "VALIDATION_FAILED"]);
    expect((await submitJs(client, FIRST, "x".repeat(20_001))).status).toBe(400);
    expect((await client.post(`/practice/challenges/${FIRST}/submissions`, { html: "", css: "", js: "", passed: true })).status).toBe(400);
  });
});

describe("the sandbox", () => {
  let author: ApiClient;

  beforeAll(async () => {
    const { client, user } = await registeredClient(baseUrl, "js-author");
    grantRole(user.email, "ADMIN");
    expect((await client.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
    author = client;
  });

  it.each(["js-sales-report", "js-todo-app", "js-carousel-autoplay", "js-async-await", "js-retry-interface"])("accepts the reference solution of %s", async (code) => {
    const response = await submitJs(author, code, JS_SOLUTIONS[code]!);
    expect(response.status).toBe(200);
    expect(response.body.data!.results.filter((r) => !r.passed)).toEqual([]);
  });

  it("stops an endless loop and stays available", async () => {
    const response = await submitJs(author, FIRST, "while (true) {}");
    expect(response.body.data!.results.at(-1)!.message).toMatch(/^Your code did not finish/);
    expect((await submitJs(author, FIRST, JS_SOLUTIONS[FIRST]!)).body.data!.passed).toBe(true);
  });

  it("fails a solution that exhausts memory", async () => {
    const response = await submitJs(author, FIRST, "const all = []; const grow = () => { all.push(new Array(1e6).fill(all.length)); Promise.resolve().then(grow); }; grow();");
    expect(response.status).toBe(200);
    expect(response.body.data!.passed).toBe(false);
  }, 40_000);

  it("gives code that escapes the vm nothing to steal: no secrets, no network, no writable files", async () => {
    // "this.constructor.constructor" is the classic vm escape. The container is the boundary behind it.
    const js = `const host = console.log.constructor("return process")();
const { execSync } = host.getBuiltinModule("node:child_process");
const run = (command) => { try { return String(execSync(command, { stdio: "pipe" })).trim(); } catch { return "refused"; } };
console.log(Object.keys(host.env).filter((name) => /DATABASE|JWT|SECRET|TOKEN/i.test(name)).length + " secrets");
console.log(run("id -u") + " " + run("touch /home/node/x && echo written") + " " + run("wget -T 2 -q -O- http://1.1.1.1 && echo online"));`;
    const response = await submitJs(author, FIRST, js);
    const [first, second] = response.body.data!.results;
    expect(first!.message).toContain('"0 secrets"');
    expect(second!.message).toContain('"1000 refused refused"');
  }, 40_000);
});

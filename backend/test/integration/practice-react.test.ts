import { beforeAll, describe, expect, inject, it } from "vitest";
import { REACT_SOLUTIONS } from "../unit/practice-react-solutions.js";
import { registeredClient, type ApiClient } from "./client.js";
import { grantRole, sql } from "./db.js";

/** React practice end to end: the real API, database and Docker sandbox. */
const baseUrl = inject("baseUrl");
const FIRST = "react-first-component";
const SECOND = "react-root-render";

interface Catalog {
  lessons: Array<{ number: number; track: string | null; title: string; challenges: Array<{ code: string; title: string; state: "LOCKED" | "AVAILABLE" | "COMPLETED"; xpReward: number }> }>;
}
interface Outcome {
  passed: boolean;
  results: Array<{ id: string; label: string; passed: boolean; message?: string }>;
  xpAwarded: number;
  firstCompletion: boolean;
  alreadyCompleted: boolean;
}

const submit = (client: ApiClient, code: string, js: string) => client.post<Outcome>(`/practice/challenges/${code}/submissions`, { html: "", css: "", js });
const catalogOf = async (client: ApiClient) => (await client.get<Catalog>("/practice/lessons")).body.data!;
const stateOf = (catalog: Catalog, code: string) => catalog.lessons.flatMap((l) => l.challenges).find((c) => c.code === code)!.state;
const count = async (table: "practice_submissions" | "practice_completions" | "xp_ledger", userId: string) =>
  (await sql<{ n: number }>(`SELECT count(*)::int AS n FROM ${table} WHERE user_id = $1`, [userId]))[0]!.n;

describe("a learner in the React lessons", () => {
  let client: ApiClient;
  let userId: string;

  beforeAll(async () => {
    ({ client, userId } = await registeredClient(baseUrl, "react"));
  });

  it("finds twenty React lessons, with the first challenge open and the rest locked", async () => {
    const lessons = (await catalogOf(client)).lessons.filter((l) => l.track === "REACT");
    expect(lessons.map((l) => l.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 42));
    const challenges = lessons.flatMap((l) => l.challenges);
    expect(challenges.map((c) => c.code).sort()).toEqual(Object.keys(REACT_SOLUTIONS).sort());
    expect(challenges.filter((c) => c.state !== "LOCKED").map((c) => c.code)).toEqual([FIRST]);
    expect((await client.get(`/practice/challenges/${SECOND}`)).status).toBe(403);
    const refused = await submit(client, SECOND, REACT_SOLUTIONS[SECOND]!);
    expect([refused.status, refused.body.error?.code]).toEqual([403, "CHALLENGE_LOCKED"]);
  });

  it("opens the first challenge as a React workspace, without hidden test data", async () => {
    const response = await client.get<Record<string, unknown>>(`/practice/challenges/${FIRST}`);
    expect(response.body.data).toMatchObject({ environment: "REACT", lesson: { number: 42, track: "REACT" }, state: "AVAILABLE", xpReward: 10 });
    expect(String(response.body.data!.starterHtml)).toContain('id="root"');
    expect(String(response.body.data!.starterJs)).toContain("export default function App()");
    expect(JSON.stringify(response.body.data)).not.toMatch(/"checks"|"cases"|"expect"|"run"|"hint"|"uses"|materialUrl|canva|t\.text\(/i);
  });

  it("records a failed attempt with feedback and no XP, and ignores nothing the client claims", async () => {
    const response = await submit(client, FIRST, "export default function App() { return <h1>Hi</h1>; }");
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ passed: false, xpAwarded: 0, firstCompletion: false });
    expect(await count("practice_submissions", userId)).toBe(1);
    expect(await count("practice_completions", userId)).toBe(0);
    for (const claim of [{ passed: true }, { xpAwarded: 500 }]) {
      expect((await client.post(`/practice/challenges/${FIRST}/submissions`, { html: "", css: "", js: "", ...claim })).status).toBe(400);
    }
    expect(stateOf(await catalogOf(client), SECOND)).toBe("LOCKED");
  });

  it("grants XP once under concurrent submissions, then unlocks only the next React challenge", async () => {
    const responses = await Promise.all([1, 2, 3].map(() => submit(client, FIRST, REACT_SOLUTIONS[FIRST]!)));
    const accepted = responses.filter((r) => r.status === 200);
    expect(accepted.reduce((sum, r) => sum + r.body.data!.xpAwarded, 0)).toBe(10);
    for (const refused of responses.filter((r) => r.status !== 200)) expect([refused.status, refused.body.error?.code]).toEqual([503, "RUNNER_BUSY"]);

    const again = await submit(client, FIRST, REACT_SOLUTIONS[FIRST]!);
    expect(again.body.data).toMatchObject({ passed: true, xpAwarded: 0, firstCompletion: false, alreadyCompleted: true });
    expect(await count("xp_ledger", userId)).toBe(1);
    expect(await count("practice_completions", userId)).toBe(1);

    const open = (await catalogOf(client)).lessons.flatMap((l) => l.challenges).filter((c) => c.state === "AVAILABLE");
    expect(open.map((c) => c.code)).toEqual(["html-first-document", "js-first-output", SECOND, "node-hello-print", "express-first-server"]);
  }, 30_000);

  it("keeps the history and stores only App.jsx", async () => {
    await client.post(`/practice/challenges/${FIRST}/submissions`, { html: "<p>ignored</p>", css: "p{}", js: "let marker = 1;" });
    const response = await client.get<{ latestSubmission: object; submissions: unknown[]; completion: object }>(`/practice/challenges/${FIRST}`);
    expect(response.body.data!.latestSubmission).toMatchObject({ js: "let marker = 1;", html: "", css: "", passed: false });
    expect(response.body.data!.submissions.length).toBe(await count("practice_submissions", userId));
    expect(response.body.data!.completion).toMatchObject({ xpAwarded: 10 });
  });

  it("localizes content, requirements and feedback", async () => {
    client.language = "uz";
    const lesson = (await catalogOf(client)).lessons.find((l) => l.number === 42)!;
    expect([lesson.title, lesson.challenges[0]!.title]).toEqual(["React va Vite", "Birinchi komponentingiz"]);
    const uz = await submit(client, FIRST, 'import x from "lodash";\nexport default function App() { return x; }');
    expect(uz.body.data!.results.at(-1)!.message).toContain("bu yerda import qilib boʻlmaydi");
    client.language = "ru";
    const ru = await submit(client, FIRST, "export default function App() { return <div>; }");
    client.language = null;
    expect(ru.body.data!.results.at(-1)!.message).toMatch(/^В коде синтаксическая ошибка \(строка 1\)/);
  }, 30_000);
});

describe("the sandbox for React", () => {
  let author: ApiClient;

  beforeAll(async () => {
    const { client, user } = await registeredClient(baseUrl, "react-author");
    grantRole(user.email, "ADMIN");
    expect((await client.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
    author = client;
  });

  it.each(["react-shopping-cart", "react-pomodoro", "react-countries-explorer", "react-router-news-detail", "react-user-context", "react-news-platform"])(
    "accepts the reference solution of %s",
    async (code) => {
      const response = await submit(author, code, REACT_SOLUTIONS[code]!);
      expect(response.status).toBe(200);
      expect(response.body.data!.results.filter((r) => !r.passed)).toEqual([]);
    },
    30_000,
  );

  it("stops an endless render and stays available", async () => {
    const response = await submit(author, FIRST, "export default function App() { while (true) {} }");
    expect(response.body.data!.passed).toBe(false);
    expect(response.body.data!.results.at(-1)!.message).toMatch(/^Your code did not finish/);
    expect((await submit(author, FIRST, REACT_SOLUTIONS[FIRST]!)).body.data!.passed).toBe(true);
  }, 60_000);

  it("gives code that escapes the vm nothing to steal: no secrets, no network, no writable files", async () => {
    const js = `const host = console.log.constructor("return process")();
const { execSync } = host.getBuiltinModule("node:child_process");
const run = (command) => { try { return String(execSync(command, { stdio: "pipe" })).trim(); } catch { return "refused"; } };
const secrets = Object.keys(host.env).filter((name) => /DATABASE|JWT|SECRET|TOKEN/i.test(name)).length;
throw new Error([secrets, run("id -u"), run("touch /home/node/x && echo written"), run("wget -T 2 -q -O- http://1.1.1.1 && echo online")].join(" "));`;
    const response = await submit(author, FIRST, js);
    expect(response.body.data!.results.at(-1)!.message).toContain("0 1000 refused refused");
  }, 40_000);
});

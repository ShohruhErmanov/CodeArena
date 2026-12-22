import { beforeAll, describe, expect, inject, it } from "vitest";
import { NODE_SOLUTIONS, QUIZ_ANSWERS } from "../unit/practice-node-solutions.js";
import { registeredClient, type ApiClient } from "./client.js";
import { sql } from "./db.js";

/** Backend (Node.js) practice end to end: the real API, database and Docker sandbox. */
const baseUrl = inject("baseUrl");
const LESSON_62 = ["node-hello-print", "node-variable-greeting", "node-simple-sum", "node-greet-function", "node-set-timeout", "node-first-script", "node-browser-to-node"];
const FIRST = LESSON_62[0]!;
const SCRIPT = "node-first-script";
const QUIZ = "node-environment-quiz";

interface Challenge {
  code: string;
  kind: string | null;
  state: "LOCKED" | "AVAILABLE" | "COMPLETED";
  prerequisites: Array<{ code: string }>;
}
interface Catalog {
  lessons: Array<{ number: number; track: string | null; title: string; hasContent: boolean; challenges: Challenge[] }>;
}
interface Outcome {
  passed: boolean;
  totalCount: number;
  results: Array<{ id: string; label: string; passed: boolean; message?: string }>;
  xpAwarded: number;
  firstCompletion: boolean;
  alreadyCompleted: boolean;
}

const submit = (client: ApiClient, code: string, body: Record<string, unknown>) => client.post<Outcome>(`/practice/challenges/${code}/submissions`, { html: "", css: "", ...body });
const catalogOf = async (client: ApiClient) => (await client.get<Catalog>("/practice/lessons")).body.data!;
const xpRows = async (userId: string) => (await sql<{ n: number }>("SELECT count(*)::int AS n FROM xp_ledger WHERE user_id = $1", [userId]))[0]!.n;

describe("a learner in the backend lessons", () => {
  let client: ApiClient;
  let userId: string;

  beforeAll(async () => {
    ({ client, userId } = await registeredClient(baseUrl, "node"));
  });

  it("finds twelve backend lessons with study text, the first coding task open and the rest locked", async () => {
    const catalog = await catalogOf(client);
    const lessons = catalog.lessons.filter((l) => l.track === "BACKEND");
    expect(lessons.map((l) => l.number)).toEqual(Array.from({ length: 12 }, (_, i) => i + 62));
    expect(lessons.every((l) => l.hasContent)).toBe(true);
    const challenges = lessons.flatMap((l) => l.challenges);
    expect(challenges).toHaveLength(Object.keys(NODE_SOLUTIONS).length + Object.keys(QUIZ_ANSWERS).length);
    expect(challenges.filter((c) => c.state !== "LOCKED")).toMatchObject([{ code: FIRST, kind: "CODE", state: "AVAILABLE", prerequisites: [] }]);
    expect(lessons[0]!.challenges.map((c) => c.code)).toEqual(LESSON_62);
    expect(lessons[0]!.challenges.every((c) => c.kind !== "QUIZ")).toBe(true);
  });

  it("serves the first lesson's study text in Uzbek, and refuses the next lesson until the first is done", async () => {
    client.language = "uz";
    const first = await client.get<{ title: string; content: { sections: unknown[]; examples: unknown[] } }>("/practice/lessons/62/content");
    client.language = null;
    expect(first.status).toBe(200);
    expect(first.body.data!.title).toBe("Node.js nima?");
    expect(first.body.data!.content.sections.length).toBeGreaterThan(0);
    const next = await client.get("/practice/lessons/63/content");
    expect([next.status, next.body.error?.code]).toEqual([403, "LESSON_LOCKED"]);
    const missing = await client.get("/practice/lessons/1/content");
    expect(missing.status).toBe(404);
  });

  it("lists the three course materials in Russian", async () => {
    client.language = "ru";
    const response = await client.get<Array<{ kind: string; title: string }>>("/practice/materials/backend");
    client.language = null;
    expect(response.status).toBe(200);
    expect(response.body.data!.map((m) => m.kind)).toEqual(["OVERVIEW", "TEACHER_GUIDE", "STUDENT_CHECKLIST"]);
    expect(response.body.data![1]!.title).toBe("Рекомендации для преподавателя");
    expect((await client.get("/practice/materials/python")).status).toBe(400);
  });

  it("opens lesson 62's first task in the code editor, with its starter code and no hidden values", async () => {
    const response = await client.get<Record<string, unknown>>(`/practice/challenges/${FIRST}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ kind: "CODE", lesson: { number: 62, track: "BACKEND" }, starterJs: expect.stringContaining("console.log") });
    expect(JSON.stringify(response.body.data)).not.toMatch(/"expect"|"cases"|"checks"|"hint"/);
    const locked = await client.get(`/practice/challenges/${LESSON_62[1]}`);
    expect([locked.status, locked.body.error?.code]).toEqual([403, "CHALLENGE_LOCKED"]);
  });

  it("runs a coding task in the sandbox: no XP and a simple explanation when wrong, 10 XP once when right, then the next task opens", async () => {
    const before = await xpRows(userId);
    const wrong = await submit(client, FIRST, { js: 'process.stdout.write("Salom, Node.js!\\n");' });
    expect(wrong.status).toBe(200);
    expect(wrong.body.data).toMatchObject({ passed: false, xpAwarded: 0 });
    expect(wrong.body.data!.results.find((r) => r.id === "uses-log")).toMatchObject({ passed: false, message: expect.stringContaining("console.log") });
    expect(await xpRows(userId)).toBe(before);

    const right = await submit(client, FIRST, { js: NODE_SOLUTIONS[FIRST]! });
    expect(right.body.data).toMatchObject({ passed: true, firstCompletion: true, xpAwarded: 10 });
    const again = await submit(client, FIRST, { js: NODE_SOLUTIONS[FIRST]! });
    expect(again.body.data).toMatchObject({ passed: true, firstCompletion: false, alreadyCompleted: true, xpAwarded: 0 });
    expect(await xpRows(userId)).toBe(before + 1);
    const history = await sql<{ n: number }>("SELECT count(*)::int AS n FROM practice_submissions s JOIN practice_challenges c ON c.id = s.challenge_id WHERE s.user_id = $1 AND c.code = $2", [userId, FIRST]);
    expect(history[0]!.n).toBe(3);
    expect(await catalogOf(client).then((c) => c.lessons.flatMap((l) => l.challenges).find((x) => x.code === LESSON_62[1])!.state)).toBe("AVAILABLE");
  }, 60_000);

  it("explains a hard-coded answer in Uzbek and accepts the real one", async () => {
    client.language = "uz";
    const faked = await submit(client, "node-variable-greeting", { js: 'const name = "Ali";\nconsole.log("Salom, Ali!");' });
    client.language = null;
    expect(faked.body.data!.passed).toBe(false);
    expect(faked.body.data!.results.find((r) => !r.passed)).toMatchObject({ id: "uses-variable", message: expect.stringContaining("Oʻzgaruvchini") });
    const real = await submit(client, "node-variable-greeting", { js: NODE_SOLUTIONS["node-variable-greeting"]! });
    expect(real.body.data).toMatchObject({ passed: true, xpAwarded: 10 });
  }, 60_000);

  it("finishes lesson 62 task by task, which opens lesson 63", async () => {
    for (const code of LESSON_62.slice(2)) {
      const result = await submit(client, code, { js: NODE_SOLUTIONS[code]! });
      expect([code, result.body.data!.passed]).toEqual([code, true]);
    }
    expect((await client.get("/practice/lessons/63/content")).status).toBe(200);
    expect(await catalogOf(client).then((c) => c.lessons.flatMap((l) => l.challenges).find((x) => x.code === QUIZ)!.state)).toBe("AVAILABLE");
  }, 120_000);

  it("shows quiz questions of a later lesson without the right answers", async () => {
    const response = await client.get<Record<string, unknown>>(`/practice/challenges/${QUIZ}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ environment: "QUIZ", kind: "QUIZ", lesson: { number: 63, track: "BACKEND" } });
    const questions = response.body.data!.questions as Array<{ id: string; kind: string; options?: string[] }>;
    expect(questions.map((q) => q.id)).toEqual(Object.keys(QUIZ_ANSWERS[QUIZ]!));
    expect(JSON.stringify(response.body.data)).not.toMatch(/"answer"|"accept"|"checks"|"hint"/);
  });

  it("grades quiz answers on the server: explanations and no XP when wrong, XP once when right", async () => {
    const before = await xpRows(userId);
    const wrong = await submit(client, QUIZ, { answers: { ...QUIZ_ANSWERS[QUIZ], lts: "0" } });
    expect(wrong.status).toBe(200);
    expect(wrong.body.data).toMatchObject({ passed: false, xpAwarded: 0 });
    expect(wrong.body.data!.results.find((r) => r.id === "lts")).toMatchObject({ passed: false, message: expect.stringContaining("LTS") });
    expect(await xpRows(userId)).toBe(before);

    const right = await submit(client, QUIZ, { answers: QUIZ_ANSWERS[QUIZ]! });
    expect(right.body.data).toMatchObject({ passed: true, firstCompletion: true, xpAwarded: 10 });
    const again = await submit(client, QUIZ, { answers: QUIZ_ANSWERS[QUIZ]! });
    expect(again.body.data).toMatchObject({ passed: true, firstCompletion: false, alreadyCompleted: true, xpAwarded: 0 });
    expect(await xpRows(userId)).toBe(before + 1);

    const stored = await sql<{ answers: Record<string, string> }>("SELECT answers FROM practice_submissions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1", [userId]);
    expect(stored[0]!.answers).toEqual(QUIZ_ANSWERS[QUIZ]);
  });

  it("refuses code for a quiz and answers for a code challenge", async () => {
    const code = await submit(client, QUIZ, { js: "console.log(1)" });
    expect([code.status, code.body.error?.code]).toEqual([400, "VALIDATION_FAILED"]);
    const answers = await submit(client, SCRIPT, { js: "", answers: { a: "1" } });
    expect([answers.status, answers.body.error?.code]).toEqual([400, "VALIDATION_FAILED"]);
    const malformed = await submit(client, QUIZ, { answers: { lts: 1 } });
    expect(malformed.status).toBe(400);
  });
});

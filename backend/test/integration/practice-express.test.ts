import { beforeAll, describe, expect, inject, it } from "vitest";
import { EXPRESS_SOLUTIONS } from "../unit/practice-express-solutions.js";
import { registeredClient, type ApiClient } from "./client.js";
import { sql } from "./db.js";

/** Express.js practice end to end: the real API, database and Docker sandbox. */
const baseUrl = inject("baseUrl");
const CODES = Object.keys(EXPRESS_SOLUTIONS);
const FIRST = "express-first-server";
const ITEM = "express-can-server";

interface Challenge {
  code: string;
  kind: string | null;
  xpReward: number;
  state: "LOCKED" | "AVAILABLE" | "COMPLETED";
}
interface Catalog {
  lessons: Array<{ number: number; track: string | null; hasContent: boolean; challenges: Challenge[] }>;
}
interface Outcome {
  passed: boolean;
  results: Array<{ id: string; passed: boolean; message?: string }>;
  xpAwarded: number;
  firstCompletion: boolean;
}
interface Material {
  code: string;
  kind: string;
  title: string;
  sections: Array<{ items: string[]; checks?: Array<{ code: string; lesson: number }> }>;
  marked?: string[];
}

const submit = async (client: ApiClient, code: string, js: string) => (await client.post<Outcome>(`/practice/challenges/${code}/submissions`, { html: "", css: "", js })).body.data!;
const expressLessons = async (client: ApiClient) => (await client.get<Catalog>("/practice/lessons")).body.data!.lessons.filter((l) => l.track === "EXPRESS");
const xpOf = async (userId: string) => (await sql<{ n: number }>("SELECT coalesce(sum(amount), 0)::int AS n FROM xp_ledger WHERE user_id = $1", [userId]))[0]!.n;
const materialsOf = async (client: ApiClient) => (await client.get<Material[]>("/practice/materials/express")).body.data!;

describe("a learner in the Express.js lessons", () => {
  let client: ApiClient;
  let userId: string;

  beforeAll(async () => {
    ({ client, userId } = await registeredClient(baseUrl, "express"));
  });

  it("finds twelve lessons with study text and only the first challenge open", async () => {
    const lessons = await expressLessons(client);
    expect(lessons.map((l) => l.number)).toEqual(Array.from({ length: 12 }, (_, i) => i + 74));
    expect(lessons.every((l) => l.hasContent)).toBe(true);
    const challenges = lessons.flatMap((l) => l.challenges);
    expect(challenges.map((c) => c.code).sort()).toEqual([...CODES].sort());
    expect(challenges.some((c) => c.kind === "QUIZ")).toBe(false);
    expect(challenges.filter((c) => c.state !== "LOCKED").map((c) => c.code)).toEqual([FIRST]);
  });

  it("serves the first lesson in Uzbek and keeps the second closed", async () => {
    client.language = "uz";
    const first = await client.get<{ title: string }>("/practice/lessons/74/content");
    client.language = null;
    expect(first.body.data!.title).toBe("Express.js nima?");
    expect((await client.get("/practice/lessons/75/content")).status).toBe(403);
  });

  it("opens a challenge in the Node.js environment without its hidden values", async () => {
    const { body } = await client.get<Record<string, unknown>>(`/practice/challenges/${FIRST}`);
    expect(body.data).toMatchObject({ environment: "NODE", kind: "CODE", lesson: { number: 74, track: "EXPRESS" } });
    expect(JSON.stringify(body.data)).not.toMatch(/"expect"|"cases"|"checks"|"hint"/);
  });

  it("gives three materials that are not challenges, and saves the ticks of this learner only", async () => {
    const before = await xpOf(userId);
    const materials = await materialsOf(client);
    expect(materials.map((m) => m.kind)).toEqual(["OVERVIEW", "TEACHER_GUIDE", "STUDENT_CHECKLIST"]);
    expect(materials.map((m) => m.marked)).toEqual([undefined, undefined, []]);
    expect(materials[2]!.sections.flatMap((s) => s.checks ?? [])).toHaveLength(12);

    for (let i = 0; i < 2; i++) expect((await client.put(`/practice/checklist/${ITEM}`, { done: true })).status).toBe(200);
    expect((await materialsOf(client))[2]!.marked).toEqual([ITEM]);
    const { client: other } = await registeredClient(baseUrl, "express-other");
    expect((await materialsOf(other))[2]!.marked).toEqual([]);

    await client.put(`/practice/checklist/${ITEM}`, { done: false });
    expect((await materialsOf(client))[2]!.marked).toEqual([]);
    expect(await xpOf(userId)).toBe(before);
    expect((await expressLessons(client)).flatMap((l) => l.challenges).filter((c) => c.state !== "LOCKED")).toHaveLength(1);
  });

  it("refuses unknown checklist items, wrong bodies and guests", async () => {
    expect((await client.put("/practice/checklist/express-can-fly", { done: true })).status).toBe(404);
    expect((await client.put(`/practice/checklist/${ITEM}`, { done: "yes" })).status).toBe(400);
    expect((await client.put(`/practice/checklist/${ITEM}`, { done: true, userId: "someone" })).status).toBe(400);
    const guest = await fetch(`${baseUrl}/practice/materials/express`);
    expect([401, 404]).toContain(guest.status);
  });

  it("grades a wrong server without XP, and a right one with XP once", async () => {
    const before = await xpOf(userId);
    const wrong = await submit(client, FIRST, EXPRESS_SOLUTIONS[FIRST]!.replace("Hello, Express!", "Hello"));
    expect(wrong).toMatchObject({ passed: false, xpAwarded: 0 });
    expect(wrong.results.find((r) => !r.passed)?.message?.length ?? 0).toBeGreaterThan(0);
    expect(await xpOf(userId)).toBe(before);
    expect(await submit(client, FIRST, EXPRESS_SOLUTIONS[FIRST]!)).toMatchObject({ passed: true, firstCompletion: true, xpAwarded: 10 });
    expect(await submit(client, FIRST, EXPRESS_SOLUTIONS[FIRST]!)).toMatchObject({ passed: true, firstCompletion: false, xpAwarded: 0 });
    expect(await xpOf(userId)).toBe(before + 10);
  }, 60_000);

  it("can be finished to the end in the real sandbox, for the XP the catalogue promises", async () => {
    const before = await xpOf(userId);
    const open = (await expressLessons(client)).flatMap((l) => l.challenges).filter((c) => c.state !== "COMPLETED");
    for (const { code } of open) {
      const outcome = await submit(client, code, EXPRESS_SOLUTIONS[code]!);
      expect([code, outcome?.results.filter((r) => !r.passed)]).toEqual([code, []]);
    }
    expect((await expressLessons(client)).flatMap((l) => l.challenges).every((c) => c.state === "COMPLETED")).toBe(true);
    expect(await xpOf(userId)).toBe(before + open.reduce((sum, c) => sum + c.xpReward, 0));
  }, 300_000);
});

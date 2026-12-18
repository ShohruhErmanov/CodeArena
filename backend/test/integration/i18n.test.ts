import { describe, expect, inject, it } from "vitest";
import { SOLUTIONS } from "../unit/practice-solutions.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");
const FIRST = "html-first-document";

interface Outcome {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: Array<{ id: string; label: string; passed: boolean; message?: string }>;
  xpAwarded: number;
  firstCompletion: boolean;
}

describe("i18n: API errors follow Accept-Language", () => {
  it("translates the message and keeps the error code", async () => {
    const client = new ApiClient(baseUrl);
    const english = await client.get("/practice/lessons");
    client.language = "ru-RU,ru;q=0.9,en;q=0.5";
    const russian = await client.get("/practice/lessons");
    client.language = "uz";
    const uzbek = await client.get("/practice/lessons");
    expect([english.status, russian.status, uzbek.status]).toEqual([401, 401, 401]);
    expect(russian.body.error?.code).toBe(english.body.error?.code);
    expect(uzbek.body.error?.code).toBe(english.body.error?.code);
    expect(russian.body.error?.message).not.toBe(english.body.error?.message);
    expect(russian.body.error?.message).toMatch(/[А-Яа-я]/);
    expect(uzbek.body.error?.message).not.toBe(english.body.error?.message);
  });

  it("falls back to English for unsupported languages", async () => {
    const client = new ApiClient(baseUrl);
    const english = await client.get("/practice/lessons");
    client.language = "de-DE";
    expect((await client.get("/practice/lessons")).body.error?.message).toBe(english.body.error?.message);
  });
});

describe("i18n: practice in another language grades the same way", () => {
  it("localizes the catalogue and the feedback, stores English results and grants XP once", async () => {
    const { client, userId } = await registeredClient(baseUrl, "i18n");
    const english = (await client.get<{ lessons: Array<{ title: string | null }> }>("/practice/lessons")).body.data!;
    client.language = "uz";
    const uzbek = (await client.get<{ lessons: Array<{ title: string | null }> }>("/practice/lessons")).body.data!;
    expect(uzbek.lessons).toHaveLength(english.lessons.length);
    expect(uzbek.lessons[0]!.title).not.toBe(english.lessons[0]!.title);

    // A wrong answer in Russian: same checks and pass/fail as in English, Russian text.
    client.language = "en";
    const wrongEn = (await client.post<Outcome>(`/practice/challenges/${FIRST}/submissions`, { html: "<p>hi</p>", css: "" })).body.data!;
    client.language = "ru";
    const wrongRu = (await client.post<Outcome>(`/practice/challenges/${FIRST}/submissions`, { html: "<p>hi</p>", css: "" })).body.data!;
    expect(wrongRu.passed).toBe(false);
    expect(wrongRu.results.map((r) => [r.id, r.passed])).toEqual(wrongEn.results.map((r) => [r.id, r.passed]));
    expect(wrongRu.results[0]!.label).not.toBe(wrongEn.results[0]!.label);
    expect(wrongRu.xpAwarded).toBe(0);

    // The correct solution in Uzbek passes and pays XP once; a second pass pays nothing.
    client.language = "uz";
    const first = (await client.post<Outcome>(`/practice/challenges/${FIRST}/submissions`, SOLUTIONS[FIRST]!)).body.data!;
    const again = (await client.post<Outcome>(`/practice/challenges/${FIRST}/submissions`, SOLUTIONS[FIRST]!)).body.data!;
    expect(first.passed).toBe(true);
    expect(first.firstCompletion).toBe(true);
    expect(first.xpAwarded).toBeGreaterThan(0);
    expect(again.xpAwarded).toBe(0);
    const ledger = await sql<{ amount: number }>("SELECT amount FROM xp_ledger WHERE user_id = $1", [userId]);
    expect(ledger.map((row) => row.amount)).toEqual([first.xpAwarded]);

    // Stored results stay in English whatever language the learner used.
    const stored = await sql<{ results: Array<{ label: string }> }>(
      "SELECT results FROM practice_submissions WHERE user_id = $1 ORDER BY created_at",
      [userId],
    );
    expect(stored.at(-1)!.results.map((r) => r.label)).toEqual(wrongEn.results.map((r) => r.label));
  });
});

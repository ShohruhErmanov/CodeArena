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

describe("i18n: skill assessments", () => {
  interface Attempt {
    id: string;
    score: number | null;
    assessment: { title: string; instructions: string };
    questions: { id: number; prompt: string; options: { id: string; text: string }[] }[];
  }
  const LANGUAGES = ["en", "uz", "ru"] as const;

  it("shows one attempt in three languages, and scores the same ids", async () => {
    const { client } = await registeredClient(baseUrl);
    const [row] = await sql<{ id: number }>("select id from assessments where code = 'nodejs-beginner'");
    client.language = "uz";
    const started = (await client.post<Attempt>(`/assessments/${row!.id}/attempts`)).body.data!;
    const seen = new Map<string, Attempt>();
    for (const language of LANGUAGES) {
      client.language = language;
      seen.set(language, (await client.get<Attempt>(`/assessment-attempts/${started.id}`)).body.data!);
    }
    const { en, uz, ru } = Object.fromEntries(seen) as Record<(typeof LANGUAGES)[number], Attempt>;
    expect(started.questions).toEqual(uz.questions);
    expect(ru.questions.every((q) => /[А-Яа-я]/.test(q.prompt))).toBe(true);
    expect(ru.assessment.instructions).toMatch(/[А-Яа-я]/);
    const ids = (a: Attempt) => a.questions.map((q) => [q.id, q.options.map((o) => o.id)]);
    expect(ids(uz)).toEqual(ids(en));
    expect(ids(ru)).toEqual(ids(en));
    uz.questions.forEach((q, i) => expect(q.prompt).not.toBe(en.questions[i]!.prompt));

    const key = await sql<{ id: number; correct_option_ids: string[] }>("select id, correct_option_ids from assessment_questions where assessment_id = $1", [row!.id]);
    client.language = "ru";
    const scored = (await client.post<Attempt>(`/assessment-attempts/${started.id}/submission`, { answers: key.map((q) => ({ questionId: q.id, optionIds: q.correct_option_ids })) })).body.data!;
    expect(scored.score).toBe(100);
    expect(scored.questions).toEqual(ru.questions);
    // What the server keeps stays in English.
    const notes = await sql<{ note: string }>("select note from skill_progress_events where attempt_id = $1 and event_type = 'ASSESSMENT_PASSED'", [started.id]);
    expect(notes.map((n) => n.note)).toEqual([`${en.assessment.title}: 100%`]);
  });

  it("names an assessment with a title of its own in the skill, for a guest too", async () => {
    const guest = new ApiClient(baseUrl);
    const titles: string[] = [];
    for (const language of LANGUAGES) {
      guest.language = language;
      const { levels } = (await guest.get<{ levels: { level: string; assessment: { title: string } | null }[] }>("/skills/html-css")).body.data!;
      titles.push(levels.find((l) => l.level === "ADVANCED")!.assessment!.title);
    }
    expect(titles[0]).toBe("Diagnose a responsive dashboard");
    expect(new Set(titles).size).toBe(3);
    expect(titles[2]).toMatch(/[А-Яа-я]/);
  });
});

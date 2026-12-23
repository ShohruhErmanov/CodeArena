import { describe, expect, inject, it } from "vitest";
import { SOLUTIONS } from "../unit/practice-solutions.js";
import { ApiClient, registeredClient } from "./client.js";
import { grantRole, sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface CatalogChallenge {
  code: string;
  title: string;
  difficulty: string;
  xpReward: number;
  state: "LOCKED" | "AVAILABLE" | "COMPLETED";
  prerequisites: Array<{ code: string; completed: boolean }>;
}
interface Catalog {
  authorAccess: boolean;
  progress: { total: number; completed: number; available: number; xpEarned: number; xpAvailable: number };
  lessons: Array<{ number: number; title: string | null; status: string; note: string | null; challenges: CatalogChallenge[] }>;
}
interface Outcome {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: Array<{ id: string; label: string; passed: boolean; message?: string }>;
  xpAwarded: number;
  firstCompletion: boolean;
  alreadyCompleted: boolean;
  totalXp: number;
}

const FIRST = "html-first-document";
const SECOND = "html-headings-hierarchy";
const LOCKED = "css-flex-navbar";

const submit = (client: ApiClient, code: string, body: { html: string; css: string }) => client.post<Outcome>(`/practice/challenges/${code}/submissions`, body);
const solution = (code: string) => SOLUTIONS[code]!;

async function profileXp(userId: string): Promise<number> {
  const [row] = await sql<{ xp: number }>("SELECT xp FROM developer_profiles WHERE user_id = $1", [userId]);
  return row!.xp;
}
async function ledger(userId: string) {
  return sql<{ amount: number; source_id: string; idempotency_key: string }>("SELECT amount, source_id, idempotency_key FROM xp_ledger WHERE user_id = $1", [userId]);
}
function flatten(catalog: Catalog): CatalogChallenge[] {
  return catalog.lessons.flatMap((l) => l.challenges);
}

describe("practice: access", () => {
  it("requires a session for every endpoint", async () => {
    const anonymous = new ApiClient(baseUrl);
    expect((await anonymous.get("/practice/lessons")).status).toBe(401);
    expect((await anonymous.get(`/practice/challenges/${FIRST}`)).status).toBe(401);
    expect((await submit(anonymous, FIRST, solution(FIRST))).status).toBe(401);
  });

  it("requires the CSRF header for submissions", async () => {
    const { client } = await registeredClient(baseUrl, "prac");
    const response = await client.post(`/practice/challenges/${FIRST}/submissions`, solution(FIRST), { csrf: false });
    expect(response.status).toBe(403);
    expect(response.body.error?.code).toBe("CSRF_HEADER_MISSING");
  });

  it("answers 404 for unknown challenges and 400 for malformed codes", async () => {
    const { client } = await registeredClient(baseUrl, "prac");
    expect((await client.get("/practice/challenges/no-such-challenge")).status).toBe(404);
    expect((await client.get("/practice/challenges/NOT_valid!")).status).toBe(400);
  });
});

describe("practice: catalogue and loading", () => {
  it("lists the curriculum with placeholders, states and progress, without validation rules", async () => {
    const { client } = await registeredClient(baseUrl, "prac");
    const response = await client.get<Catalog>("/practice/lessons");
    expect(response.status).toBe(200);
    const catalog = response.body.data!;
    expect(catalog.authorAccess).toBe(false);
    expect(catalog.lessons.map((l) => l.number)).toEqual(Array.from({ length: 85 }, (_, i) => i + 1));
    const lesson13 = catalog.lessons.find((l) => l.number === 13)!;
    expect(lesson13).toMatchObject({ title: null, status: "PLACEHOLDER", challenges: [] });
    expect(catalog.lessons.find((l) => l.number === 12)).toMatchObject({ status: "UNSUPPORTED", challenges: [] });

    const challenges = flatten(catalog);
    expect(challenges.length).toBe(catalog.progress.total);
    expect(catalog.progress).toMatchObject({ completed: 0, xpEarned: 0, available: 5 });
    expect(challenges.find((c) => c.code === FIRST)!.state).toBe("AVAILABLE");
    expect(challenges.find((c) => c.code === SECOND)!.state).toBe("LOCKED");
    // HTML, JavaScript, React, Backend and Express each start with one open challenge.
    expect(challenges.filter((c) => c.state === "AVAILABLE").map((c) => c.code)).toEqual([FIRST, "js-first-output", "react-first-component", "node-hello-print", "express-first-server"]);
    expect(JSON.stringify(catalog)).not.toMatch(/"checks"|"selector"|"hint"/);
  });

  it("loads an unlocked challenge with instructions, starter code and the requirement list only", async () => {
    const { client } = await registeredClient(baseUrl, "prac");
    const response = await client.get<Record<string, unknown>>(`/practice/challenges/${FIRST}`);
    expect(response.status).toBe(200);
    const challenge = response.body.data!;
    expect(challenge).toMatchObject({ code: FIRST, difficulty: "BEGINNER", xpReward: 10, state: "AVAILABLE", completion: null, latestSubmission: null });
    expect(typeof challenge.instructions).toBe("string");
    expect(typeof challenge.starterHtml).toBe("string");
    const requirements = challenge.requirements as Array<Record<string, unknown>>;
    expect(requirements.length).toBeGreaterThan(3);
    for (const r of requirements) expect(Object.keys(r).sort()).toEqual(["id", "label"]);
    expect(JSON.stringify(challenge)).not.toMatch(/"checks"|"selector"|"hint"|"matches"/);
  });

  it("refuses to open or accept submissions for a locked challenge", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    const opened = await client.get(`/practice/challenges/${LOCKED}`);
    expect(opened.status).toBe(403);
    expect(opened.body.error?.code).toBe("CHALLENGE_LOCKED");
    const submitted = await submit(client, LOCKED, solution(LOCKED));
    expect(submitted.status).toBe(403);
    expect(submitted.body.error?.code).toBe("CHALLENGE_LOCKED");
    const [row] = await sql<{ n: number }>("SELECT count(*)::int AS n FROM practice_submissions WHERE user_id = $1", [userId]);
    expect(row!.n).toBe(0);
  });

  it("lets administrators open locked challenges to test them", async () => {
    const { client, user } = await registeredClient(baseUrl, "prac-admin");
    grantRole(user.email, "ADMIN");
    // A role change ends existing sessions: sign in again to act as the administrator.
    expect((await client.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
    const catalog = await client.get<Catalog>("/practice/lessons");
    expect(catalog.body.data!.authorAccess).toBe(true);
    const opened = await client.get<{ state: string }>(`/practice/challenges/${LOCKED}`);
    expect(opened.status).toBe(200);
    expect(opened.body.data!.state).toBe("LOCKED");
    const outcome = await submit(client, LOCKED, solution(LOCKED));
    expect(outcome.status).toBe(200);
    expect(outcome.body.data).toMatchObject({ passed: true, xpAwarded: 35 });
  });
});

describe("practice: validation and XP", () => {
  it("rejects a failing solution with per-requirement feedback and grants no XP", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    const response = await submit(client, FIRST, { html: "<h1>Hi</h1>", css: "" });
    expect(response.status).toBe(200);
    const outcome = response.body.data!;
    expect(outcome).toMatchObject({ passed: false, xpAwarded: 0, firstCompletion: false, alreadyCompleted: false });
    const failed = outcome.results.filter((r) => !r.passed);
    expect(failed.map((r) => r.id)).toEqual(expect.arrayContaining(["doctype", "html-lang", "charset", "title", "paragraph"]));
    for (const r of failed) expect(r.message).toBeTruthy();
    expect(outcome.results.find((r) => r.id === "h1")!.passed).toBe(true);
    expect(await profileXp(userId)).toBe(0);
    expect(await ledger(userId)).toEqual([]);
  });

  it("grants XP on the first passing submission, records completion, and unlocks the next challenges", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    const response = await submit(client, FIRST, solution(FIRST));
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ passed: true, xpAwarded: 10, firstCompletion: true, alreadyCompleted: false, totalXp: 10 });
    expect(await profileXp(userId)).toBe(10);
    expect(await ledger(userId)).toEqual([expect.objectContaining({ amount: 10 })]);

    const [completion] = await sql<{ xp_awarded: number }>(
      "SELECT c.xp_awarded FROM practice_completions c JOIN practice_challenges p ON p.id = c.challenge_id WHERE c.user_id = $1 AND p.code = $2",
      [userId, FIRST],
    );
    expect(completion!.xp_awarded).toBe(10);
    const [audit] = await sql<{ n: number }>("SELECT count(*)::int AS n FROM audit_logs WHERE actor_user_id = $1 AND action = 'PRACTICE_CHALLENGE_COMPLETED'", [userId]);
    expect(audit!.n).toBe(1);

    const catalog = (await client.get<Catalog>("/practice/lessons")).body.data!;
    const challenges = flatten(catalog);
    expect(challenges.find((c) => c.code === FIRST)!.state).toBe("COMPLETED");
    expect(challenges.find((c) => c.code === SECOND)!.state).toBe("AVAILABLE");
    expect(catalog.progress).toMatchObject({ completed: 1, xpEarned: 10 });
  });

  it("never grants XP twice: repeated passing submissions are recorded but award nothing", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    expect((await submit(client, FIRST, solution(FIRST))).body.data!.xpAwarded).toBe(10);
    for (let i = 0; i < 3; i++) {
      const again = await submit(client, FIRST, solution(FIRST));
      expect(again.status).toBe(200);
      expect(again.body.data).toMatchObject({ passed: true, xpAwarded: 0, firstCompletion: false, alreadyCompleted: true, totalXp: 10 });
    }
    // A failing attempt after completion keeps the completion and grants nothing.
    expect((await submit(client, FIRST, { html: "", css: "" })).body.data).toMatchObject({ passed: false, xpAwarded: 0 });
    expect(await profileXp(userId)).toBe(10);
    expect(await ledger(userId)).toHaveLength(1);
    const [counts] = await sql<{ submissions: number; completions: number }>(
      "SELECT (SELECT count(*)::int FROM practice_submissions WHERE user_id = $1) AS submissions, (SELECT count(*)::int FROM practice_completions WHERE user_id = $1) AS completions",
      [userId],
    );
    expect(counts).toEqual({ submissions: 5, completions: 1 });
  });

  it("grants XP exactly once under concurrent passing submissions", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    const responses = await Promise.all(Array.from({ length: 8 }, () => submit(client, FIRST, solution(FIRST))));
    expect(responses.every((r) => r.status === 200)).toBe(true);
    const awarded = responses.map((r) => r.body.data!.xpAwarded);
    expect(awarded.filter((xp) => xp > 0)).toEqual([10]);
    expect(responses.filter((r) => r.body.data!.firstCompletion)).toHaveLength(1);
    expect(await profileXp(userId)).toBe(10);
    expect(await ledger(userId)).toHaveLength(1);
    const [completions] = await sql<{ n: number }>("SELECT count(*)::int AS n FROM practice_completions WHERE user_id = $1", [userId]);
    expect(completions!.n).toBe(1);
  });

  it("persists completion and the latest code across sessions", async () => {
    const { client, user } = await registeredClient(baseUrl, "prac");
    await submit(client, FIRST, solution(FIRST));
    const fresh = new ApiClient(baseUrl);
    expect((await fresh.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
    const challenge = await fresh.get<{ state: string; completion: { xpAwarded: number } | null; latestSubmission: { html: string; passed: boolean } | null; submissions: unknown[] }>(
      `/practice/challenges/${FIRST}`,
    );
    expect(challenge.body.data).toMatchObject({ state: "COMPLETED", completion: { xpAwarded: 10 }, latestSubmission: { html: solution(FIRST).html, passed: true } });
    expect(challenge.body.data!.submissions).toHaveLength(1);
  });

  it("ignores no client input about XP: unknown fields are rejected", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    const response = await client.post(`/practice/challenges/${FIRST}/submissions`, { ...solution(FIRST), xpReward: 100000, passed: true });
    expect(response.status).toBe(400);
    expect(response.body.error?.code).toBe("VALIDATION_FAILED");
    expect(await profileXp(userId)).toBe(0);
  });

  it("rejects oversized code and NUL characters", async () => {
    const { client } = await registeredClient(baseUrl, "prac");
    expect((await submit(client, FIRST, { html: "x".repeat(20_001), css: "" })).status).toBe(400);
    expect((await submit(client, FIRST, { html: "a\u0000b", css: "" })).status).toBe(400);
  });
});

describe("practice: database guarantees", () => {
  it("rejects a second ledger grant, history edits and completions without a passing submission", async () => {
    const { client, userId } = await registeredClient(baseUrl, "prac");
    await submit(client, FIRST, solution(FIRST));
    const failed = (await submit(client, SECOND, { html: "", css: "" })).body.data!;
    expect(failed.passed).toBe(false);

    await expect(
      sql("INSERT INTO xp_ledger (user_id, amount, source, source_id, idempotency_key) SELECT user_id, 10, source, source_id, idempotency_key || ':dup' FROM xp_ledger WHERE user_id = $1", [userId]),
    ).rejects.toThrow(/xp_ledger_user_id_source_source_id_key/);
    await expect(sql("UPDATE xp_ledger SET amount = 999 WHERE user_id = $1", [userId])).rejects.toThrow(/append-only/);
    await expect(sql("DELETE FROM practice_completions WHERE user_id = $1", [userId])).rejects.toThrow(/append-only/);
    await expect(sql("UPDATE practice_submissions SET passed = true WHERE user_id = $1", [userId])).rejects.toThrow(/append-only/);
    await expect(
      sql(
        `INSERT INTO practice_completions (id, user_id, challenge_id, submission_id, xp_awarded)
         SELECT gen_random_uuid(), s.user_id, s.challenge_id, s.id, 10 FROM practice_submissions s WHERE s.user_id = $1 AND NOT s.passed LIMIT 1`,
        [userId],
      ),
    ).rejects.toThrow(/passing submission/);
    await expect(sql("INSERT INTO xp_ledger (user_id, amount, source, source_id, idempotency_key) VALUES ($1, 0, 'PRACTICE_CHALLENGE', 'x', $2)", [userId, `zero:${userId}`])).rejects.toThrow(
      /xp_ledger_amount_positive/,
    );
  });
});

import { randomUUID } from "node:crypto";
import { beforeAll, expect, inject, it } from "vitest";
import { ApiClient, registeredClient } from "./client.js";
import { grantRole, sql } from "./db.js";

/**
 * Slice 2.3: admission control for the Docker sandbox. A practical attempt is
 * claimed before any container starts, and one user holds one runner place.
 */
const base = inject("baseUrl");
const suffix = randomUUID().slice(0, 8);
let admin: ApiClient;

const practical = {
  language: "javascript", signature: "triple(n)", description: "Triple a number.", functionName: "triple",
  maxSourceLength: 200, starterCode: "function triple(n) {}",
  tests: [{ input: [2], expected: 6, hidden: false, points: 1 }, { input: [7], expected: 21, hidden: true, points: 1 }],
};
const solution = "function triple(n) { return n * 3; }";

/** A published Beginner practical assessment on a fresh skill; returns its id. */
async function publishedPractical(tag: string): Promise<number> {
  const skillCode = `runner-${tag}-${suffix}`;
  expect((await admin.post("/admin/skills", { code: skillCode, categoryCode: "frontend", name: skillCode,
    description: "Runner admission fixture", learningObjectives: ["Write a function"] })).status).toBe(201);
  const draft = await admin.post<{ id: number }>("/admin/assessments", {
    title: `Runner ${tag} ${suffix}`, skillCode, level: "BEGINNER", kind: "PRACTICAL_CODE", instructions: "Return n times three.",
    questions: [], practical, passingScore: 50, maxAttemptsPerDay: 3, timeLimitSeconds: 900,
  });
  expect(draft.status).toBe(201);
  expect((await admin.post(`/admin/assessments/${draft.body.data!.id}/publish`, { revision: 1 })).status).toBe(201);
  return draft.body.data!.id;
}

async function startAttempt(client: ApiClient, assessmentId: number): Promise<string> {
  const attempt = await client.post<{ id: string }>(`/assessments/${assessmentId}/attempts`);
  expect(attempt.status).toBe(201);
  return attempt.body.data!.id;
}

beforeAll(async () => {
  const { user, client } = await registeredClient(base, "runner-admin");
  grantRole(user.email, "ADMIN");
  expect((await client.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
  admin = client;
});

it("scores parallel submissions of one practical attempt exactly once", async () => {
  const id = await publishedPractical("double");
  const { client } = await registeredClient(base);
  const attemptId = await startAttempt(client, id);

  const results = await Promise.all([1, 2, 3].map(() => client.post<{ score: number }>(`/assessment-attempts/${attemptId}/submission`, { code: solution })));
  const ok = results.filter((r) => r.status === 200);
  const refused = results.filter((r) => r.status !== 200);
  expect(ok).toHaveLength(1);
  expect(ok[0]!.body.data).toMatchObject({ score: 100, passed: true });
  // Refused before running: the attempt is claimed, or already closed by the winner.
  for (const r of refused) {
    expect(r.status).toBe(409);
    expect(["SUBMISSION_IN_PROGRESS", "ATTEMPT_CLOSED"]).toContain(r.body.error?.code);
  }

  const [row] = await sql<{ status: string; scoring_started_at: Date | null; submitted_at: Date | null }>(
    "SELECT status, scoring_started_at, submitted_at FROM assessment_attempts WHERE id = $1", [attemptId]);
  expect(row).toMatchObject({ status: "SCORED" });
  expect(row!.scoring_started_at).not.toBeNull();
  const submitted = await sql<{ n: string }>(
    "SELECT count(*)::text AS n FROM audit_logs WHERE action = 'ASSESSMENT_SUBMITTED' AND entity_id = $1", [attemptId]);
  expect(submitted[0]!.n).toBe("1");
});

it("gives one user one runner place and releases the claim of a refused submission", async () => {
  const [first, second] = [await publishedPractical("one"), await publishedPractical("two")];
  const { client } = await registeredClient(base);
  const attemptA = await startAttempt(client, first);
  const attemptB = await startAttempt(client, second);

  const [a, b] = await Promise.all([
    client.post(`/assessment-attempts/${attemptA}/submission`, { code: solution }),
    client.post(`/assessment-attempts/${attemptB}/submission`, { code: solution }),
  ]);
  const statuses = [a.status, b.status].sort();
  expect(statuses).toEqual([200, 503]);
  const busy = a.status === 503 ? a : b;
  const busyAttempt = a.status === 503 ? attemptA : attemptB;
  expect(busy.body.error).toMatchObject({ code: "RUNNER_BUSY", details: { reason: "owner-busy" } });

  // Nothing ran for the refused submission: still open, claim released, so a retry is scored.
  const [open] = await sql<{ status: string; scoring_started_at: Date | null }>(
    "SELECT status, scoring_started_at FROM assessment_attempts WHERE id = $1", [busyAttempt]);
  expect(open).toMatchObject({ status: "IN_PROGRESS", scoring_started_at: null });
  const retry = await client.post(`/assessment-attempts/${busyAttempt}/submission`, { code: solution });
  expect(retry.status).toBe(200);
  expect(retry.body.data).toMatchObject({ score: 100 });
});

it("lets a stale claim from a crashed request be taken over", async () => {
  const id = await publishedPractical("stale");
  const { client } = await registeredClient(base);
  const attemptId = await startAttempt(client, id);
  await sql("UPDATE assessment_attempts SET scoring_started_at = now() WHERE id = $1", [attemptId]);
  const blocked = await client.post(`/assessment-attempts/${attemptId}/submission`, { code: solution });
  expect(blocked.status).toBe(409);
  expect(blocked.body.error?.code).toBe("SUBMISSION_IN_PROGRESS");

  await sql("UPDATE assessment_attempts SET scoring_started_at = now() - interval '5 minutes' WHERE id = $1", [attemptId]);
  const taken = await client.post(`/assessment-attempts/${attemptId}/submission`, { code: solution });
  expect(taken.status).toBe(200);
});

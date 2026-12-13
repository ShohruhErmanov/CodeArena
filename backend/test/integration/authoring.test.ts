import { randomUUID } from "node:crypto";
import { beforeAll, expect, inject, it } from "vitest";
import { ASSESSMENTS, CATEGORIES } from "../../prisma/seed-data/skills.js";
import { verifyJuniorThreshold, verifyProgression } from "./progression.js";
import { ApiClient, registeredClient } from "./client.js";
import { grantRole, sql } from "./db.js";

const base = inject("baseUrl");
const path = "/admin/assessments";
const suffix = randomUUID().slice(0, 8);
const skillCode = "author-" + suffix;
let admin: ApiClient;
let student: ApiClient;
let mentor: ApiClient;

async function withRole(role: string) {
  const { user, client } = await registeredClient(base, "author");
  grantRole(user.email, role);
  expect((await client.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
  return client;
}

beforeAll(async () => {
  admin = await withRole("ADMIN");
  mentor = await withRole("MENTOR");
  student = (await registeredClient(base)).client;
  for (const code of [skillCode, skillCode + "-js"]) {
    expect((await admin.post("/admin/skills", { code, categoryCode: "frontend", name: code,
      description: "Versioned assessment fixture", learningObjectives: ["Validate an assessment"] })).status).toBe(201);
  }
});

const question = { prompt: "Select the even number", points: 2, multiple: false,
  options: [{ id: "a", text: "2" }, { id: "b", text: "3" }], correctOptionIds: ["a"], explanation: "private rationale" };
const draft = { title: "Review " + suffix, skillCode, level: "BEGINNER", kind: "MULTIPLE_CHOICE",
  instructions: "Choose one answer.", questions: [question], passingScore: 80, maxAttemptsPerDay: 1, timeLimitSeconds: 900 };
type Row = { id: number; version: number; revision: number; status: string; questions: Array<{ id: number }> };
const start = (id: number) => "/assessments/" + id + "/attempts";

it("rejects visitors, students and mentors across authoring operations", async () => {
  for (const [client, expected] of [[new ApiClient(base), 401], [student, 403], [mentor, 403]] as const) {
    for (const route of ["", "/1", "/1/history", "/1/preview", "/1/validate"]) {
      expect((await client.get(path + route)).status).toBe(expected);
    }
    for (const route of ["", "/1/publish", "/1/revise", "/1/archive"]) {
      expect((await client.post(path + route, draft)).status).toBe(expected);
    }
    expect((await client.put(path + "/1", draft)).status).toBe(expected);
  }
  expect((await (await withRole("SUPER_ADMIN")).get(path)).status).toBe(200);
});

it("rejects unexpected nested properties, hides drafts and validates before publication", async () => {
  expect((await admin.post(path, { ...draft, questions: [{ ...question, score: 100 }] })).status).toBe(400);
  const created = await admin.post<Row>(path, { ...draft, questions: [] });
  expect(created.status).toBe(201);
  const row = created.body.data!;
  expect(row.status).toBe("DRAFT");
  expect((await student.post(start(row.id))).status).toBe(404);
  expect(JSON.stringify((await student.get("/skills/" + skillCode)).body)).not.toContain(draft.title);
  const url = path + "/" + row.id;
  expect((await admin.get(url + "/validate")).body.data).toMatchObject({ valid: false });
  expect((await admin.post(url + "/publish", { revision: 1 })).status).toBe(400);
  const saves = await Promise.all([1, 2].map(() => admin.put(url, { ...draft, revision: 1 })));
  expect(saves.map((s) => s.status).sort()).toEqual([200, 409]);
  expect((await admin.get<Row[]>(path + "?status=DRAFT&search=" + suffix)).body.data?.some((a) => a.id === row.id)).toBe(true);
});

it("serializes publication, freezes questions, preserves old scoring and carries limits across revisions", async () => {
  const row = (await admin.post<Row>(path, draft)).body.data!;
  const url = path + "/" + row.id;
  const results = await Promise.all([1, 2].map(() => admin.post(url + "/publish", { revision: 1 })));
  expect(results.map((s) => s.status).sort()).toEqual([201, 409]);
  expect((await admin.put(url, { ...draft, revision: 2 })).status).toBe(409);
  await expect(sql("UPDATE assessment_questions SET points = 3 WHERE assessment_id = $1", [row.id])).rejects.toThrow();
  const attempt = (await student.post<{ id: string; questions: { id: number }[] }>(start(row.id))).body.data!;
  expect(JSON.stringify(attempt)).not.toMatch(/correctOptionIds|private rationale|explanation/);
  const copy = (await admin.post<Row>(url + "/revise", { revision: 2 })).body.data!;
  expect(copy.version).toBe(2);
  expect(copy.questions[0]!.id).not.toBe(attempt.questions[0]!.id);
  const next = path + "/" + copy.id;
  const updated = await admin.put(next, { ...draft, revision: 1, title: "New version",
    questions: [{ ...question, prompt: "Select the odd number", correctOptionIds: ["b"] }] });
  expect(updated.status).toBe(200);
  expect((await admin.post(next + "/publish", { revision: 2 })).status).toBe(201);
  expect((await student.post(start(row.id))).status).toBe(404);
  expect((await student.post(start(copy.id))).status).toBe(422);
  const submission = "/assessment-attempts/" + attempt.id + "/submission";
  const scored = await student.post(submission, { answers: [{ questionId: attempt.questions[0]!.id, optionIds: ["a"] }] });
  expect(scored.body.data).toMatchObject({ score: 100, passed: true, assessment: { version: 1, title: draft.title } });
  expect(JSON.stringify(scored.body)).not.toMatch(/correctOptionIds|private rationale/);
  expect((await admin.post(next + "/archive", { revision: 3 })).status).toBe(201);
  expect((await admin.post(next + "/publish", { revision: 4 })).status).toBe(409);
  expect((await admin.get(next + "/history")).body.data).toMatchObject({
    versions: [{ status: "ARCHIVED", version: 2 }, { status: "ARCHIVED", version: 1 }],
    events: expect.arrayContaining([expect.objectContaining({ action: "ASSESSMENT_PUBLISHED" })]),
  });
  expect((await student.get("/assessment-attempts/" + attempt.id)).body.data).toMatchObject({ score: 100 });
});

it("protects private cases, enforces source size and evaluates weighted tests with the existing runner", async () => {
  const practical = { language: "javascript", signature: "double(n)", description: "Double a number.",
    functionName: "double", maxSourceLength: 60, starterCode: "function double(n) {}",
    tests: [{ input: [2], expected: 4, hidden: false, points: 1 }, { input: [98765], expected: 197530, hidden: true, points: 3 }] };
  const row = (await admin.post<Row>(path, { ...draft, skillCode: skillCode + "-js", kind: "PRACTICAL_CODE", questions: [], practical })).body.data!;
  const url = path + "/" + row.id;
  expect(JSON.stringify((await admin.get(url + "/preview")).body)).not.toMatch(/98765|197530/);
  expect((await admin.post(url + "/publish", { revision: 1 })).status).toBe(201);
  const attempt = (await student.post<{ id: string }>(start(row.id))).body.data!;
  expect(JSON.stringify(attempt)).not.toMatch(/98765|197530/);
  const submit = "/assessment-attempts/" + attempt.id + "/submission";
  expect((await student.post(submit, { code: "x".repeat(61) })).status).toBe(400);
  expect((await student.post(submit, { code: "x", passed: true })).status).toBe(400);
  const result = await student.post(submit, { code: "function double() { return 4; }" });
  expect(result.body.data).toMatchObject({ score: 25, passed: false });
  expect(JSON.stringify(result.body)).not.toMatch(/98765|197530/);
});

it("publishes one version for each seeded target and rejects a competing Intermediate publication", async () => {
  const copy = await admin.post<Row>(path, { ...draft, skillCode: "html-css", level: "INTERMEDIATE" });
  expect(copy.status).toBe(201);
  expect((await admin.post(path + "/" + copy.body.data!.id + "/publish", { revision: 1 })).status).toBe(400);
  const rows = await sql<{ code: string; skill: string | null; level: string | null; rank: string | null }>(
    `SELECT a.code, s.code AS skill, a.level, r.code AS rank FROM assessments a
     LEFT JOIN skills s ON s.id = a.skill_id LEFT JOIN developer_ranks r ON r.id = a.target_rank_id
     WHERE a.status = 'PUBLISHED' AND a.is_active AND a.code = ANY($1)`,
    [ASSESSMENTS.map((a) => a.code)],
  );
  expect(rows).toHaveLength(49);
  for (const { code, target } of ASSESSMENTS) {
    expect(rows.find((row) => row.code === code)).toMatchObject(target);
  }
});

it("counts three approved Intermediate skills toward Junior without bypassing other rank requirements", async () => {
  const { client } = await registeredClient(base, "threshold");
  await verifyJuniorThreshold(client, mentor);
});

it.each(CATEGORIES.flatMap((category) => category.skills))(
  "enforces the complete assessment and mentor progression for $code",
  async (skill) => {
    const { client } = await registeredClient(base, "progress");
    await verifyProgression(skill, client, mentor, student);
  },
);

it("rejects invalid private cases and preserves the existing publication on conflict", async () => {
  const malformed = await admin.post<Row>(path, {
    ...draft, kind: "PRACTICAL_CODE", questions: [],
    practical: { functionName: "f", signature: "f(n)", description: "Return n", starterCode: "function f(n) {}",
      language: "javascript", maxSourceLength: 200, tests: [{ input: [1], expected: 1, hidden: false, points: 1 }] },
  });
  expect(malformed.status).toBe(201);
  expect((await admin.post(path + "/" + malformed.body.data!.id + "/publish", { revision: 1 })).status).toBe(400);
  const other = await admin.post<Row>(path, { ...draft, skillCode: "html-css" });
  expect((await admin.post(path + "/" + other.body.data!.id + "/publish", { revision: 1 })).status).toBe(400);
  expect((await student.get("/skills/html-css")).status).toBe(200);
});

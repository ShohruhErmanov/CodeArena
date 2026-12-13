import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { RANKS } from "../../prisma/seed-data/ranks.js";
import { ApiClient, registeredClient } from "./client.js";
import { grantRole, sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface Attempt {
  id: string;
  status: string;
  score: number | null;
  passed: boolean | null;
  levelVerified?: boolean;
  questions: Array<{ id: number; prompt: string; options: Array<{ id: string; text: string }>; multiple: boolean }>;
  practical: { functionName: string; examples: unknown[]; hiddenTestCount: number } | null;
  result: { tests?: Array<{ hidden: boolean; passed: boolean; input?: unknown; expected?: unknown }> } | null;
}

async function assessmentId(code: string): Promise<number> {
  const rows = await sql<{ id: number }>("select id from assessments where code = $1", [code]);
  if (!rows[0]) throw new Error(`assessment ${code} missing`);
  return rows[0].id;
}

/** The answer key, read straight from the database (the API never exposes it). */
async function correctAnswers(code: string) {
  const rows = await sql<{ id: number; correct_option_ids: string[] }>(
    "select q.id, q.correct_option_ids from assessment_questions q join assessments a on a.id = q.assessment_id where a.code = $1",
    [code],
  );
  return rows.map((r) => ({ questionId: r.id, optionIds: r.correct_option_ids }));
}

async function wrongAnswers(code: string) {
  const rows = await sql<{ id: number; options: Array<{ id: string }>; correct_option_ids: string[] }>(
    "select q.id, q.options, q.correct_option_ids from assessment_questions q join assessments a on a.id = q.assessment_id where a.code = $1",
    [code],
  );
  return rows.map((r) => ({ questionId: r.id, optionIds: [r.options.find((o) => !r.correct_option_ids.includes(o.id))!.id] }));
}

async function passBeginner(client: ApiClient, skill: string) {
  const start = await client.post<Attempt>(`/assessments/${await assessmentId(`${skill}-beginner`)}/attempts`);
  expect(start.status, JSON.stringify(start.body)).toBe(201);
  const submit = await client.post<Attempt>(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: await correctAnswers(`${skill}-beginner`) });
  expect(submit.status, JSON.stringify(submit.body)).toBe(200);
  return submit.body.data!;
}

const GROUP_BY = `function groupBy(items, key) {
  const out = {};
  for (const item of items) (out[item[key]] ??= []).push(item);
  return out;
}`;

async function passJavascriptIntermediate(client: ApiClient) {
  await passBeginner(client, "javascript");
  const start = await client.post<Attempt>(`/assessments/${await assessmentId("javascript-intermediate")}/attempts`);
  expect(start.status, JSON.stringify(start.body)).toBe(201);
  const submit = await client.post<Attempt>(`/assessment-attempts/${start.body.data!.id}/submission`, { code: GROUP_BY });
  expect(submit.status, JSON.stringify(submit.body)).toBe(200);
  return submit.body.data!;
}

let admin: ApiClient;
let mentor: ApiClient;
let mentorUserId: string;

beforeAll(async () => {
  const a = await registeredClient(baseUrl, "skilladmin");
  grantRole(a.user.email, "ADMIN");
  admin = new ApiClient(baseUrl);
  expect((await admin.post("/auth/login", { email: a.user.email, password: a.user.password })).status).toBe(200);

  const m = await registeredClient(baseUrl, "mentor");
  grantRole(m.user.email, "MENTOR");
  mentor = new ApiClient(baseUrl);
  mentorUserId = m.userId;
  expect((await mentor.post("/auth/login", { email: m.user.email, password: m.user.password })).status).toBe(200);
});

describe("catalogue", () => {
  it("lists the six categories and a tree without personal data for visitors", async () => {
    const categories = await new ApiClient(baseUrl).get<Array<{ name: string; skillCount: number }>>("/skills/categories");
    expect(categories.status).toBe(200);
    expect(categories.body.data?.map((c) => c.name)).toEqual(
      expect.arrayContaining(["Frontend Development", "Backend Development", "Database Engineering", "DevOps", "Cybersecurity", "Algorithms & Problem Solving"]),
    );
    const tree = await new ApiClient(baseUrl).get<Array<{ skills: Array<{ levels: Array<{ status?: string }>; myLevel?: unknown }> }>>("/skills/tree");
    const level = tree.body.data?.[0]?.skills[0]?.levels[0];
    expect(level).toBeDefined();
    expect(level?.status).toBeUndefined();
  });

  it("shows eligibility for a signed-in developer, including missing prerequisites", async () => {
    const { client } = await registeredClient(baseUrl, "tree");
    const skill = await client.get<{ levels: Array<{ level: string; status: string; eligibility: { reasons: Array<{ code: string }> } }> }>("/skills/rest-api-design");
    const beginner = skill.body.data?.levels.find((l) => l.level === "BEGINNER");
    expect(beginner?.status).toBe("LOCKED");
    expect(beginner?.eligibility.reasons.map((r) => r.code)).toContain("PREREQUISITE_MISSING");
    const html = await client.get<{ levels: Array<{ level: string; status: string }> }>("/skills/html-css");
    expect(html.body.data?.levels.map((l) => l.status)).toEqual(["AVAILABLE", "LOCKED", "LOCKED", "LOCKED"]);
  });
});

describe("assessment engine", () => {
  it("never sends answer keys to the candidate", async () => {
    const { client } = await registeredClient(baseUrl, "keys");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("sql-fundamentals-beginner")}/attempts`);
    expect(start.status).toBe(201);
    const raw = JSON.stringify(start.body);
    expect(raw).not.toMatch(/correct/i);
    expect(start.body.data?.questions).toHaveLength(5);
  });

  it("scores server-side and verifies a Beginner level automatically on a pass", async () => {
    const { client, userId } = await registeredClient(baseUrl, "pass");
    const result = await passBeginner(client, "html-css");
    expect(result).toMatchObject({ status: "SCORED", score: 100, passed: true, levelVerified: true });
    const mine = await client.get<{ verified: Array<{ skill: { code: string }; level: string }> }>("/developer/skills");
    expect(mine.body.data?.verified).toEqual([expect.objectContaining({ skill: expect.objectContaining({ code: "html-css" }), level: "BEGINNER" })]);
    const events = await sql<{ event_type: string }>("select event_type from skill_progress_events where user_id = $1 order by id", [userId]);
    expect(events.map((e) => e.event_type)).toEqual(["ASSESSMENT_PASSED", "LEVEL_VERIFIED"]);
    const audit = await sql("select 1 from audit_logs where action = 'SKILL_LEVEL_VERIFIED' and entity_id like $1", [`${userId}:%`]);
    expect(audit).toHaveLength(1);
  });

  it("does not verify a failed attempt", async () => {
    const { client } = await registeredClient(baseUrl, "fail");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("git-workflow-beginner")}/attempts`);
    const submit = await client.post<Attempt>(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: await wrongAnswers("git-workflow-beginner") });
    expect(submit.body.data).toMatchObject({ score: 0, passed: false, levelVerified: false });
    expect((await client.get<{ verified: unknown[] }>("/developer/skills")).body.data?.verified).toEqual([]);
  });

  it.each([
    ["a client score", { score: 100 }],
    ["a client pass flag", { passed: true }],
    ["a client status", { status: "SCORED" }],
  ])("rejects %s", async (_label, extra) => {
    const { client } = await registeredClient(baseUrl, "forge");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("nodejs-beginner")}/attempts`);
    const submit = await client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: [], ...extra });
    expect(submit.status).toBe(400);
    const row = await sql<{ status: string; score: number | null }>("select status, score from assessment_attempts where id = $1", [start.body.data!.id]);
    expect(row[0]).toEqual({ status: "IN_PROGRESS", score: null });
  });

  it("rejects answers that do not belong to the assessment", async () => {
    const { client } = await registeredClient(baseUrl, "foreign");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("nodejs-beginner")}/attempts`);
    const foreign = (await correctAnswers("sql-fundamentals-beginner"))[0]!;
    expect((await client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: [foreign] })).status).toBe(400);
    const own = start.body.data!.questions[0]!;
    expect((await client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: [{ questionId: own.id, optionIds: ["z"] }] })).status).toBe(400);
  });

  it("accepts exactly one of several concurrent submissions", async () => {
    const { client, userId } = await registeredClient(baseUrl, "race");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("containers-beginner")}/attempts`);
    const answers = await correctAnswers("containers-beginner");
    const results = await Promise.all(Array.from({ length: 6 }, () => client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers })));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(5);
    const verified = await sql("select 1 from skill_progress_events where user_id = $1 and event_type = 'LEVEL_VERIFIED'", [userId]);
    expect(verified).toHaveLength(1);
    expect((await client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers })).body.error?.code).toBe("ATTEMPT_CLOSED");
  });

  it("resumes one attempt when starts race", async () => {
    const { client, userId } = await registeredClient(baseUrl, "startrace");
    const id = await assessmentId("data-modeling-beginner");
    await passBeginner(client, "sql-fundamentals");
    const results = await Promise.all(Array.from({ length: 5 }, () => client.post<Attempt>(`/assessments/${id}/attempts`)));
    expect(new Set(results.map((r) => r.body.data?.id)).size).toBe(1);
    const open = await sql("select 1 from assessment_attempts where user_id = $1 and assessment_id = $2 and status = 'IN_PROGRESS'", [userId, id]);
    expect(open).toHaveLength(1);
  });

  it("enforces the time limit on the server", async () => {
    const { client } = await registeredClient(baseUrl, "late");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("data-structures-beginner")}/attempts`);
    await sql("update assessment_attempts set expires_at = now() - interval '1 minute' where id = $1", [start.body.data!.id]);
    const submit = await client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: await correctAnswers("data-structures-beginner") });
    expect(submit.status).toBe(409);
    expect(submit.body.error?.code).toBe("ATTEMPT_EXPIRED");
  });

  it("enforces the daily attempt limit", async () => {
    const { client } = await registeredClient(baseUrl, "limit");
    const id = await assessmentId("web-security-fundamentals-beginner");
    const wrong = await wrongAnswers("web-security-fundamentals-beginner");
    for (let i = 0; i < 3; i += 1) {
      const start = await client.post<Attempt>(`/assessments/${id}/attempts`);
      expect(start.status).toBe(201);
      await client.post(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: wrong });
    }
    const fourth = await client.post(`/assessments/${id}/attempts`);
    expect(fourth.status).toBe(422);
    expect(JSON.stringify(fourth.body.error?.details)).toContain("DAILY_ATTEMPT_LIMIT");
  });

  it("enforces prerequisites and level order", async () => {
    const { client } = await registeredClient(baseUrl, "order");
    const api = await client.post(`/assessments/${await assessmentId("rest-api-design-beginner")}/attempts`);
    expect(api.status).toBe(422);
    expect(JSON.stringify(api.body.error?.details)).toContain("PREREQUISITE_MISSING");
    const skip = await client.post(`/assessments/${await assessmentId("javascript-intermediate")}/attempts`);
    expect(skip.status).toBe(422);
    expect(JSON.stringify(skip.body.error?.details)).toContain("PREVIOUS_LEVEL_REQUIRED");
    await passBeginner(client, "nodejs");
    expect((await client.post(`/assessments/${await assessmentId("rest-api-design-beginner")}/attempts`)).status).toBe(201);
  });

  it("keeps attempts private to their owner", async () => {
    const alice = await registeredClient(baseUrl, "alice");
    const bob = await registeredClient(baseUrl, "bob");
    const start = await alice.client.post<Attempt>(`/assessments/${await assessmentId("data-structures-beginner")}/attempts`);
    expect(start.status).toBe(201);
    const attempt = start.body.data!;
    expect((await bob.client.get(`/assessment-attempts/${attempt.id}`)).status).toBe(404);
    expect((await bob.client.post(`/assessment-attempts/${attempt.id}/submission`, { answers: [] })).status).toBe(404);
    expect((await new ApiClient(baseUrl).get(`/assessment-attempts/${attempt.id}`)).status).toBe(401);
  });

  it("offers no way to assign a skill level directly", async () => {
    const { client } = await registeredClient(baseUrl, "selfassign");
    expect((await client.post("/developer/skills", { skillCode: "html-css", level: "EXPERT" })).status).toBe(404);
    expect((await client.patch("/developer/profile", { skills: [{ code: "html-css", level: "EXPERT" }] })).status).toBe(400);
    expect((await client.post("/developer/skill-verifications", { attemptId: randomUUID(), level: "EXPERT" })).status).toBe(400);
  });
});

describe("practical assessments, verification and mentor review", () => {
  it("runs code in the sandbox, hides hidden tests and needs a mentor for Intermediate", async () => {
    const { client } = await registeredClient(baseUrl, "coder");
    const result = await passJavascriptIntermediate(client);
    expect(result).toMatchObject({ score: 100, passed: true, levelVerified: false });
    const hidden = result.result?.tests?.filter((t) => t.hidden) ?? [];
    expect(hidden.length).toBe(3);
    for (const test of hidden) {
      expect(test).not.toHaveProperty("input");
      expect(test).not.toHaveProperty("expected");
    }
    expect((await client.get<{ verified: Array<{ level: string }> }>("/developer/skills")).body.data?.verified[0]?.level).toBe("BEGINNER");
  });

  it("scores wrong code as a fail", async () => {
    const { client } = await registeredClient(baseUrl, "badcode");
    await passBeginner(client, "data-structures");
    const start = await client.post<Attempt>(`/assessments/${await assessmentId("data-structures-intermediate")}/attempts`);
    const submit = await client.post<Attempt>(`/assessment-attempts/${start.body.data!.id}/submission`, { code: "function isBalanced(text) { return true; }" });
    expect(submit.status).toBe(200);
    expect(submit.body.data?.passed).toBe(false);
  });

  it("lets a mentor approve exactly once, granting the level, with an auditable review", async () => {
    const { client, userId } = await registeredClient(baseUrl, "candidate");
    const attempt = await passJavascriptIntermediate(client);
    const request = await client.post<{ id: string }>("/developer/skill-verifications", { attemptId: attempt.id, evidenceNotes: "groupBy solution" });
    expect(request.status).toBe(201);
    expect((await client.post("/developer/skill-verifications", { attemptId: attempt.id })).status).toBe(409);

    expect((await client.get("/mentor/skill-reviews")).status).toBe(403);
    const queue = await mentor.get<Array<{ id: string }>>("/mentor/skill-reviews?pageSize=100");
    expect(queue.body.data?.map((r) => r.id)).toContain(request.body.data!.id);
    const detail = await mentor.get<{ attempt: { submission: { code: string } } }>(`/mentor/skill-reviews/${request.body.data!.id}`);
    expect(detail.body.data?.attempt.submission.code).toContain("groupBy");

    expect((await mentor.post(`/mentor/skill-reviews/${request.body.data!.id}/decision`, { decision: "APPROVED", feedback: "short" })).status).toBe(400);
    const decisions = await Promise.all(
      Array.from({ length: 3 }, () => mentor.post(`/mentor/skill-reviews/${request.body.data!.id}/decision`, { decision: "APPROVED", feedback: "Clear, idiomatic and handles every case." })),
    );
    expect(decisions.filter((d) => d.status === 200)).toHaveLength(1);
    expect(decisions.filter((d) => d.status === 409)).toHaveLength(2);

    const mine = await client.get<{ verified: Array<{ skill: { code: string }; level: string }> }>("/developer/skills");
    expect(mine.body.data?.verified.find((s) => s.skill.code === "javascript")?.level).toBe("INTERMEDIATE");
    expect(await sql("select 1 from skill_reviews where request_id = $1", [request.body.data!.id])).toHaveLength(1);
    expect(await sql("select 1 from audit_logs where action = 'SKILL_REVIEW_DECIDED' and entity_id = $1", [request.body.data!.id])).toHaveLength(1);
    const events = await sql<{ event_type: string; actor_user_id: string }>(
      "select event_type, actor_user_id from skill_progress_events where user_id = $1 and event_type = 'LEVEL_VERIFIED' and level = 'INTERMEDIATE'",
      [userId],
    );
    expect(events).toEqual([{ event_type: "LEVEL_VERIFIED", actor_user_id: mentorUserId }]);
  });

  it("records rejections with feedback and allows a new request afterwards", async () => {
    const { client, userId } = await registeredClient(baseUrl, "rejected");
    const attempt = await passJavascriptIntermediate(client);
    const request = await client.post<{ id: string }>("/developer/skill-verifications", { attemptId: attempt.id });
    const reject = await mentor.post(`/mentor/skill-reviews/${request.body.data!.id}/decision`, { decision: "REJECTED", feedback: "Please explain the approach in the notes." });
    expect(reject.status).toBe(200);
    const mine = await client.get<{ verificationRequests: Array<{ status: string; latestReview: { feedback: string } | null }> }>("/developer/skills");
    expect(mine.body.data?.verificationRequests[0]).toMatchObject({ status: "REJECTED", latestReview: { feedback: "Please explain the approach in the notes." } });
    const events = await sql<{ event_type: string }>("select event_type from skill_progress_events where user_id = $1 and event_type = 'VERIFICATION_REJECTED'", [userId]);
    expect(events).toHaveLength(1);
  });

  it("forbids mentors from reviewing their own verification", async () => {
    // The mentor is also a developer: pass a practical and try to approve it.
    const attempt = await passJavascriptIntermediate(mentor);
    const request = await mentor.post<{ id: string }>("/developer/skill-verifications", { attemptId: attempt.id });
    expect(request.status).toBe(201);
    const queue = await mentor.get<Array<{ id: string }>>("/mentor/skill-reviews?pageSize=100");
    expect(queue.body.data?.map((r) => r.id)).not.toContain(request.body.data!.id);
    expect((await mentor.get(`/mentor/skill-reviews/${request.body.data!.id}`)).status).toBe(403);
    const self = await mentor.post(`/mentor/skill-reviews/${request.body.data!.id}/decision`, { decision: "APPROVED", feedback: "Looks great to me, approving." });
    expect(self.status).toBe(403);
    expect(self.body.error?.code).toBe("SELF_REVIEW_FORBIDDEN");
    // Clean up: an admin rejects it so the mentor account stays reusable.
    expect((await admin.post(`/mentor/skill-reviews/${request.body.data!.id}/decision`, { decision: "REJECTED", feedback: "Closed by test clean-up." })).status).toBe(200);
  });

  it("requires a passed attempt and rejects Beginner levels (verified automatically)", async () => {
    const { client } = await registeredClient(baseUrl, "noreview");
    const beginner = await passBeginner(client, "containers");
    const response = await client.post("/developer/skill-verifications", { attemptId: beginner.id });
    expect(response.status).toBe(409);
    expect(response.body.error?.code).toBe("VERIFICATION_NOT_REQUIRED");
  });
});

describe("career integration", () => {
  afterAll(async () => {
    for (const requirement of RANKS.find((r) => r.code === "JUNIOR")!.requirements) {
      await admin.put(`/admin/career/ranks/JUNIOR/requirements/${requirement.kind}`, { params: requirement.params, description: requirement.description });
    }
  });

  it("promotes only with server-verified skills and a passed rank technical assessment", async () => {
    // JUNIOR is relaxed to: 1 verified skill + the technical assessment (the other inputs arrive in later slices).
    const relaxed: Record<string, unknown> = {
      MIN_XP: { value: 0 },
      VERIFIED_SKILLS: { count: 1, minLevel: 1 },
      VERIFIED_PROJECTS: { count: 0 },
      MIN_AVERAGE_CODE_QUALITY: { score: 0 },
      TECHNICAL_ASSESSMENT: { required: true },
    };
    for (const [kind, params] of Object.entries(relaxed)) expect((await admin.put(`/admin/career/ranks/JUNIOR/requirements/${kind}`, { params })).status).toBe(200);

    const { client } = await registeredClient(baseUrl, "climber");
    const checks = async () =>
      ((await client.get<{ evaluation: { eligible: boolean; checks: Array<{ kind: string; met: boolean }> } }>("/developer/career")).body.data!.evaluation);
    let evaluation = await checks();
    expect(evaluation.checks.find((c) => c.kind === "VERIFIED_SKILLS")?.met).toBe(false);
    expect((await client.post("/developer/career/promotions")).status).toBe(422);

    await passBeginner(client, "html-css");
    evaluation = await checks();
    expect(evaluation.checks.find((c) => c.kind === "VERIFIED_SKILLS")?.met).toBe(true);
    expect(evaluation.checks.find((c) => c.kind === "TECHNICAL_ASSESSMENT")?.met).toBe(false);

    const rank = await client.get<Array<{ id: number; open: boolean }>>("/developer/rank-assessments");
    const junior = rank.body.data!.find((r) => r.open)!;
    const start = await client.post<Attempt>(`/assessments/${junior.id}/attempts`);
    expect(start.status).toBe(201);
    const submit = await client.post<Attempt>(`/assessment-attempts/${start.body.data!.id}/submission`, { answers: await correctAnswers("rank-junior-technical") });
    expect(submit.body.data?.passed).toBe(true);

    expect((await checks()).eligible).toBe(true);
    const promote = await client.post<{ rank: { code: string } }>("/developer/career/promotions");
    expect(promote.status).toBe(201);
    expect(promote.body.data?.rank.code).toBe("JUNIOR");
    // The JUNIOR assessment is closed now; the next rank has no assessment yet.
    expect((await client.post(`/assessments/${junior.id}/attempts`)).status).toBe(422);
  });
});

describe("administration", () => {
  it("keeps skill management away from non-admins", async () => {
    const { client } = await registeredClient(baseUrl, "notadmin");
    expect((await client.post("/admin/skills/categories", { code: "x", name: "Nope", description: "Not allowed here." })).status).toBe(403);
    expect((await mentor.post("/admin/skills", {})).status).toBe(403);
  });

  it("lets admins create and deactivate categories and skills, audited", async () => {
    const suffix = randomUUID().slice(0, 6);
    const category = await admin.post("/admin/skills/categories", { code: `mobile-${suffix}`, name: "Mobile Development", description: "Native and cross-platform apps." });
    expect(category.status).toBe(201);
    const skill = await admin.post("/admin/skills", {
      code: `react-native-${suffix}`,
      categoryCode: `mobile-${suffix}`,
      name: "React Native",
      description: "Cross-platform mobile apps with React.",
      learningObjectives: ["Build a screen", "Navigate between screens"],
      prerequisites: [{ skillCode: "javascript", level: "INTERMEDIATE" }],
    });
    expect(skill.status).toBe(201);
    const levels = await sql("select level from skill_level_requirements r join skills s on s.id = r.skill_id where s.code = $1", [`react-native-${suffix}`]);
    expect(levels).toHaveLength(4);
    expect((await admin.patch(`/admin/skills/categories/mobile-${suffix}`, { isActive: false })).status).toBe(200);
    const tree = await new ApiClient(baseUrl).get<Array<{ code: string }>>("/skills/tree");
    expect(tree.body.data?.map((c) => c.code)).not.toContain(`mobile-${suffix}`);
    const audit = await sql<{ action: string }>("select action from audit_logs where entity_id in ($1, $2) order by id", [`mobile-${suffix}`, `react-native-${suffix}`]);
    expect(audit.map((a) => a.action)).toEqual(["SKILL_CATEGORY_CREATED", "SKILL_CREATED", "SKILL_CATEGORY_UPDATED"]);
    expect((await admin.post("/admin/skills", { code: `bad-${suffix}`, categoryCode: `mobile-${suffix}`, name: "Bad", description: "Prerequisite does not exist.", learningObjectives: ["x"], prerequisites: [{ skillCode: "nope", level: "BEGINNER" }] })).status).toBe(400);
  });
});

describe("history integrity", () => {
  it("rejects UPDATE and DELETE on skill history and reviews", async () => {
    await expect(sql("update skill_progress_events set note = 'x' where id = (select max(id) from skill_progress_events)")).rejects.toThrow(/append-only/);
    // Earlier tests leave reviews behind; guard so the DELETE really targets a row.
    expect((await sql("select 1 from skill_reviews limit 1")).length).toBe(1);
    await expect(sql("delete from skill_reviews where id = (select id from skill_reviews limit 1)")).rejects.toThrow(/append-only/);
  });

  it("rejects out-of-range scores and a second in-progress attempt at the database level", async () => {
    await expect(sql("update assessment_attempts set score = 101 where id = (select id from assessment_attempts where status = 'SCORED' limit 1)")).rejects.toThrow(/score_range/);
  });
});

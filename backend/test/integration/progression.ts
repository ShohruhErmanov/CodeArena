import { expect } from "vitest";
import { ASSESSMENTS, type SeedSkill } from "../../prisma/seed-data/skills.js";
import { SKILL_LEVELS, type SkillLevelCode } from "../../src/modules/skills/domain/levels.js";
import type { ApiClient } from "./client.js";
import { solutions } from "./practical-solutions.js";

interface LevelView {
  level: SkillLevelCode;
  status: string;
  eligibility: { reasons: Array<{ code: string }> };
  assessment: { id: number; title: string } | null;
}
interface Attempt {
  id: string;
  questions: Array<{ id: number; prompt: string }>;
  practical: { functionName: string } | null;
}
interface Event {
  eventType: string;
  level: string;
  skill: { code: string } | null;
}

async function levels(client: ApiClient, code: string) {
  const result = await client.get<{ levels: LevelView[] }>("/skills/" + code);
  expect(result.status).toBe(200);
  return result.body.data!.levels;
}

function startPath(level: LevelView) {
  return "/assessments/" + level.assessment!.id + "/attempts";
}

async function attemptAssessment(client: ApiClient, code: string, view: LevelView, answerCount?: number) {
  const spec = ASSESSMENTS.find((a) => "skill" in a.target && a.target.skill === code && a.target.level === view.level)!;
  expect(view.status).toBe("AVAILABLE");
  expect(view.assessment?.title).toBe(spec.title);
  const start = await client.post<Attempt>(startPath(view));
  expect(start.status).toBe(201);
  const attempt = start.body.data!;
  expect(JSON.stringify(attempt)).not.toMatch(/correctOptionIds|explanation|"tests":/);
  // Use the trusted seed key by prompt. The HTTP client only receives option IDs and text.
  const body = attempt.practical
    ? { code: solutions[attempt.practical.functionName] }
    : { answers: attempt.questions.slice(0, answerCount).map(({ id, prompt }) => ({
        questionId: id, optionIds: spec.questions!.find((q) => q.prompt === prompt)!.correctOptionIds,
      })) };
  const result = await client.post("/assessment-attempts/" + attempt.id + "/submission", body);
  expect(result.status).toBe(200);
  return { id: attempt.id, result: result.body.data };
}

export async function passBeginner(client: ApiClient, code: string) {
  return pass(client, code, (await levels(client, code))[0]!);
}

async function pass(client: ApiClient, code: string, view: LevelView) {
  const attempt = await attemptAssessment(client, code, view);
  expect(attempt.result).toMatchObject({
    score: 100, passed: true, levelVerified: view.level === "BEGINNER",
    assessment: { skill: { code }, level: { level: view.level } },
  });
  return attempt.id;
}

async function qualifyingSkills(client: ApiClient) {
  const career = await client.get<{ evaluation: { checks: Array<{ kind: string; current: number }> } }>("/developer/career");
  expect(career.status).toBe(200);
  return career.body.data!.evaluation.checks.find((c) => c.kind === "VERIFIED_SKILLS")!.current;
}

export async function verifyJuniorThreshold(client: ApiClient, mentor: ApiClient) {
  const endpoint = "/developer/skill-verifications";
  const targets = ["html-css", "sql-fundamentals", "git-workflow"];
  for (const [index, code] of targets.entries()) {
    await pass(client, code, (await levels(client, code))[0]!);
    const intermediate = (await levels(client, code))[1]!;
    const failed = await attemptAssessment(client, code, intermediate, 2);
    expect(failed.result).toMatchObject({ score: 50, passed: false, levelVerified: false });
    expect((await client.post(endpoint, { attemptId: failed.id })).status).toBe(422);
    const passing = await attemptAssessment(client, code, intermediate, 3);
    expect(passing.result).toMatchObject({ score: 75, passed: true, levelVerified: false });
    const request = await client.post<{ id: string }>(endpoint, { attemptId: passing.id });
    expect(request.status).toBe(201);
    expect(await qualifyingSkills(client)).toBe(index);
    const decision = await mentor.post("/mentor/skill-reviews/" + request.body.data!.id + "/decision", {
      decision: "APPROVED", feedback: "Meets the Intermediate criteria after review.",
    });
    expect(decision.status).toBe(200);
    expect(await qualifyingSkills(client)).toBe(index + 1);
  }
  expect((await client.get("/developer/career")).body.data).toMatchObject({
    rank: { code: "INTERN" },
    evaluation: { eligible: false, checks: expect.arrayContaining([
      expect.objectContaining({ kind: "VERIFIED_SKILLS", current: 3, met: true }),
    ]) },
  });
  expect((await client.post("/developer/career/promotions")).status).toBe(422);
}

/** Exercise every gate through HTTP, without assigning a level or changing the Junior rules. */
export async function verifyProgression(skill: SeedSkill, client: ApiClient, mentor: ApiClient, outsider: ApiClient) {
  const initial = await levels(client, skill.code);
  expect(initial.map((row) => row.level)).toEqual(SKILL_LEVELS);
  expect(initial.every((row) => row.assessment !== null)).toBe(true);
  expect((await client.post(startPath(initial[1]!))).status).toBe(422);
  for (const prerequisite of skill.prerequisites ?? []) {
    expect(initial[0]!.eligibility.reasons.map((reason) => reason.code)).toContain("PREREQUISITE_MISSING");
    expect((await client.post(startPath(initial[0]!))).status).toBe(422);
    await pass(client, prerequisite.skill, (await levels(client, prerequisite.skill))[0]!);
  }

  await pass(client, skill.code, (await levels(client, skill.code))[0]!);
  expect(await qualifyingSkills(client)).toBe(0);
  for (const index of [1, 2, 3]) {
    const rows = await levels(client, skill.code);
    const current = rows[index]!;
    const next = rows[index + 1];
    const attemptId = await pass(client, skill.code, current);
    const endpoint = "/developer/skill-verifications";
    expect((await outsider.post(endpoint, { attemptId })).status).toBe(404);
    if (index >= 2) {
      const missing = await client.post(endpoint, { attemptId });
      expect(missing.body.error?.code).toBe("EVIDENCE_REQUIRED");
      expect(missing.status).toBe(400);
      expect((await client.post(endpoint, { attemptId, evidenceUrl: "http://example.org/work" })).status).toBe(400);
    }
    const request = await client.post<{ id: string }>(endpoint, {
      attemptId, ...(index >= 2 ? { evidenceUrl: "https://example.org/project" } : {}),
    });
    expect(request.status).toBe(201);
    const pending = await levels(client, skill.code);
    expect(pending[index]!.status).toBe("IN_REVIEW");
    expect(pending[index - 1]!.status).toBe("VERIFIED");
    expect((await client.post(startPath(current))).status).toBe(422);
    if (next) {
      expect(pending[index + 1]!.status).toBe("LOCKED");
      expect((await client.post(startPath(next))).status).toBe(422);
    }
    if (index === 1) expect(await qualifyingSkills(client)).toBe(0);
    const decisionPath = "/mentor/skill-reviews/" + request.body.data!.id + "/decision";
    const decision = { decision: "APPROVED", feedback: "Verified the scored attempt and all required supporting work." };
    expect((await client.post(decisionPath, decision)).status).toBe(403);
    expect((await mentor.post(decisionPath, decision)).status).toBe(200);
    const after = await levels(client, skill.code);
    expect(after[index]!.status).toBe("VERIFIED");
    if (next) expect(after[index + 1]!.status).toBe("AVAILABLE");
    expect(await qualifyingSkills(client)).toBe(1);
  }

  const mine = await client.get("/developer/skills");
  expect(mine.body.data).toMatchObject({
    verified: expect.arrayContaining([expect.objectContaining({ skill: expect.objectContaining({ code: skill.code }), level: "EXPERT" })]),
  });
  const history = await client.get<Event[]>("/developer/skills/history?pageSize=50");
  expect(history.status).toBe(200);
  const events = history.body.data!.filter((event) => event.skill?.code === skill.code).reverse();
  expect(events.map(({ level, eventType }) => [level, eventType])).toEqual(
    SKILL_LEVELS.flatMap((level) => [
      [level, "ASSESSMENT_PASSED"],
      ...(level === "BEGINNER" ? [] : [[level, "VERIFICATION_REQUESTED"]]),
      [level, "LEVEL_VERIFIED"],
    ]),
  );
}

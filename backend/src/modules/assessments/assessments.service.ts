import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type Assessment, type AssessmentAttempt } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import type { PracticalContent } from "../skills/domain/content.js";
import { LEVEL_NAMES } from "../skills/domain/levels.js";
import { AnswerValidationError, scoreMultipleChoice, scorePractical } from "../skills/domain/scoring.js";
import { SkillProgressService } from "../skills/skill-progress.service.js";
import { SkillsService } from "../skills/skills.service.js";
import type { SubmitAttemptDto } from "./dto/assessment.dto.js";
import { canonical } from "./runner/harness.js";
import { publicPractical, publicQuestion } from "./authoring.js";
import { CodeRunner } from "./runner/code-runner.js";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Network latency allowance after the time limit. */
const SUBMIT_GRACE_MS = 5_000;
const PER_CALL_TIMEOUT_MS = 1_000;
/** Longer than the worst queue wait plus a 15 s run; an older claim belongs to a crashed request. */
const SCORING_CLAIM_TTL_MS = 120_000;

type AssessmentWithTarget = Assessment & {
  skill: { id: number; code: string; name: string } | null;
  targetRank: { id: number; code: string; title: string; level: number } | null;
};

interface PracticalTestResult {
  index: number;
  hidden: boolean;
  passed: boolean;
  input?: unknown[];
  expected?: unknown;
  actual?: string;
  error?: string;
}

@Injectable()
export class AssessmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly skills: SkillsService,
    private readonly progress: SkillProgressService,
    private readonly runner: CodeRunner,
  ) {}

  /**
   * Starts (or resumes) an attempt. Every gate is server-side: active content,
   * prerequisites, previous level, pending reviews, daily attempt limit, rank
   * order, runner availability. The time limit starts now, on the server clock.
   */
  async start(userId: string, assessmentId: number) {
    const assessment = await this.loadAssessment(assessmentId);
    if (assessment.kind === "PRACTICAL_CODE" && !this.runner.available) {
      throw new ApiError(HttpStatus.SERVICE_UNAVAILABLE, "RUNNER_UNAVAILABLE", "Practical assessments are unavailable on this server right now");
    }

    const open = await this.prisma.assessmentAttempt.findFirst({ where: { userId, assessmentId, status: "IN_PROGRESS" } });
    if (open && !this.isExpired(open)) return this.view(open.id, userId);
    if (open) await this.prisma.assessmentAttempt.updateMany({ where: { id: open.id, status: "IN_PROGRESS" }, data: { status: "EXPIRED" } });

    if (assessment.purpose === "SKILL_LEVEL") {
      const eligibility = await this.skills.eligibility(this.prisma, userId, assessment.skillId!, assessment.level!, { id: assessment.id, maxAttemptsPerDay: assessment.maxAttemptsPerDay });
      if (!eligibility.allowed) {
        throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, "NOT_ELIGIBLE", eligibility.reasons[0]?.message ?? "Not eligible", { reasons: eligibility.reasons });
      }
    } else {
      await this.assertRankAssessmentEligible(userId, assessment);
    }

    try {
      const attempt = await this.prisma.$transaction(async (tx) => {
        // Serialize creation with retirement without holding locks while scoring.
        const active = await tx.$queryRaw<Array<{ id: number }>>`
          SELECT id FROM assessments WHERE id = ${assessmentId} AND status = 'PUBLISHED' FOR SHARE`;
        if (!active.length) throw new ApiError(404, "NOT_FOUND", "Assessment not found");
        return tx.assessmentAttempt.create({
          data: {
            userId,
            assessmentId,
            expiresAt: assessment.timeLimitSeconds ? new Date(Date.now() + assessment.timeLimitSeconds * 1000) : null,
          },
        });
      });
      return this.view(attempt.id, userId);
    } catch (error) {
      // A concurrent start already created the in-progress attempt (partial unique index): resume it.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const existing = await this.prisma.assessmentAttempt.findFirstOrThrow({ where: { userId, assessmentId, status: "IN_PROGRESS" } });
        return this.view(existing.id, userId);
      }
      throw error;
    }
  }

  /** Own attempts only. Another user's attempt is reported as not found (no id probing). */
  async view(attemptId: string, userId: string) {
    const attempt = await this.prisma.assessmentAttempt.findFirst({
      where: { id: attemptId, userId },
      include: {
        assessment: {
          include: {
            skill: { select: { id: true, code: true, name: true } },
            targetRank: { select: { id: true, code: true, title: true, level: true } },
            questions: { orderBy: { sortOrder: "asc" } },
          },
        },
        verificationRequest: { select: { id: true, status: true } },
      },
    });
    if (!attempt) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Attempt not found");
    const a = attempt.assessment;
    const practical = a.practical as unknown as PracticalContent | null;
    const inProgress = attempt.status === "IN_PROGRESS" && !this.isExpired(attempt);

    return {
      id: attempt.id,
      status: attempt.status === "IN_PROGRESS" && !inProgress ? "EXPIRED" : attempt.status,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      submittedAt: attempt.submittedAt,
      serverTime: new Date(),
      assessment: {
        id: a.id,
        version: a.version,
        title: a.title,
        instructions: a.instructions,
        kind: a.kind,
        purpose: a.purpose,
        passingScore: a.passingScore,
        timeLimitSeconds: a.timeLimitSeconds,
        skill: a.skill ? { code: a.skill.code, name: a.skill.name } : null,
        level: a.level ? { level: a.level, name: LEVEL_NAMES[a.level] } : null,
        targetRank: a.targetRank ? { code: a.targetRank.code, title: a.targetRank.title } : null,
      },
      // Questions without answer keys; practical: starter code and visible examples only.
      questions:
        a.kind === "MULTIPLE_CHOICE"
          ? a.questions.map(publicQuestion)
          : [],
      practical: publicPractical(practical),
      score: attempt.score,
      passed: attempt.passed,
      result: attempt.status === "SCORED" ? attempt.result : null,
      submission: attempt.status === "SCORED" ? attempt.submission : null,
      verificationRequest: attempt.verificationRequest,
    };
  }

  /**
   * Scores a submission. The client sends answers or code only; the server loads
   * the key, scores, and records the result with a conditional update, so exactly
   * one of several concurrent submissions is recorded (the rest get 409).
   */
  async submit(userId: string, attemptId: string, dto: SubmitAttemptDto, ip: string | null) {
    const attempt = await this.prisma.assessmentAttempt.findFirst({
      where: { id: attemptId, userId },
      include: { assessment: { include: { skill: { select: { id: true, code: true, name: true } }, targetRank: { select: { id: true, code: true, title: true, level: true } }, questions: true } } },
    });
    if (!attempt) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Attempt not found");
    if (attempt.status !== "IN_PROGRESS") throw new ApiError(HttpStatus.CONFLICT, "ATTEMPT_CLOSED", "This attempt has already been submitted or has expired");
    if (attempt.expiresAt && Date.now() > attempt.expiresAt.getTime() + SUBMIT_GRACE_MS) {
      await this.prisma.assessmentAttempt.updateMany({ where: { id: attempt.id, status: "IN_PROGRESS" }, data: { status: "EXPIRED" } });
      throw new ApiError(HttpStatus.CONFLICT, "ATTEMPT_EXPIRED", "The time limit for this attempt has passed");
    }

    const a = attempt.assessment;
    if (a.kind === "MULTIPLE_CHOICE") {
      const outcome = await this.record(attempt.id, a, userId, this.scoreChoices(a, dto), ip);
      return { ...(await this.view(attempt.id, userId)), levelVerified: outcome.verified === "granted" };
    }

    // Validate, then claim the attempt before any sandbox run: parallel submissions
    // of one attempt cannot each start a container. If the run or the recording
    // fails, this request releases its own claim (never a newer one) so the
    // developer can resubmit without waiting for the claim to go stale.
    this.assertCodeSubmission(a, dto);
    const claimedAt = await this.claimForScoring(attempt.id);
    let outcome: { verified: "granted" | "already" | null };
    try {
      outcome = await this.record(attempt.id, a, userId, await this.scoreCode(a, dto, userId), ip);
    } catch (error) {
      await this.releaseScoringClaim(attempt.id, claimedAt);
      throw error;
    }
    return { ...(await this.view(attempt.id, userId)), levelVerified: outcome.verified === "granted" };
  }

  /**
   * Stores a score exactly once (conditional on the attempt still being open),
   * with its audit entry, progress event and any automatic level grant, in one
   * transaction.
   */
  private record(
    attemptId: string,
    a: AssessmentWithTarget,
    userId: string,
    scored: { score: number; passed: boolean; submission: unknown; result: unknown },
    ip: string | null,
  ): Promise<{ verified: "granted" | "already" | null }> {
    const attempt = { id: attemptId };
    return this.prisma.$transaction(async (tx) => {
      const recorded = await tx.assessmentAttempt.updateMany({
        where: { id: attempt.id, status: "IN_PROGRESS" },
        data: {
          status: "SCORED",
          submittedAt: new Date(),
          score: scored.score,
          passed: scored.passed,
          submission: scored.submission as unknown as Prisma.InputJsonValue,
          result: scored.result as unknown as Prisma.InputJsonValue,
        },
      });
      if (recorded.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "ATTEMPT_CLOSED", "This attempt was already submitted");

      await this.audit.record(
        { actorUserId: userId, action: "ASSESSMENT_SUBMITTED", entityType: "AssessmentAttempt", entityId: attempt.id, metadata: { assessment: a.code, score: scored.score, passed: scored.passed }, ipAddress: ip },
        tx,
      );

      let verified: "granted" | "already" | null = null;
      if (a.purpose === "SKILL_LEVEL" && a.skill && a.level) {
        await this.progress.recordEvent(tx, {
          userId,
          skillId: a.skill.id,
          level: a.level,
          eventType: scored.passed ? "ASSESSMENT_PASSED" : "ASSESSMENT_FAILED",
          attemptId: attempt.id,
          actorUserId: userId,
          note: `${a.title}: ${scored.score}%`,
        });
        if (scored.passed) {
          const rule = await tx.skillLevelRequirement.findUnique({ where: { skillId_level: { skillId: a.skill.id, level: a.level } } });
          // Levels that need neither evidence nor a mentor are verified by the passed assessment itself.
          if (rule && !rule.requiresEvidence && !rule.requiresMentorReview) {
            verified = await this.progress.grantLevel(tx, {
              userId,
              skillId: a.skill.id,
              level: a.level,
              actorUserId: null,
              attemptId: attempt.id,
              note: `Verified by passing ${a.title}`,
              ip,
            });
          }
        }
      }
      return { verified };
    });
  }

  async listMine(userId: string, page: number, pageSize: number) {
    const where = { userId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.assessmentAttempt.findMany({
        where,
        orderBy: { startedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          status: true,
          score: true,
          passed: true,
          startedAt: true,
          submittedAt: true,
          verificationRequest: { select: { id: true, status: true } },
          assessment: { select: { id: true, title: true, kind: true, purpose: true, level: true, skill: { select: { code: true, name: true } }, targetRank: { select: { code: true, title: true } } } },
        },
      }),
      this.prisma.assessmentAttempt.count({ where }),
    ]);
    return new Paginated(rows, { page, pageSize, total });
  }

  /** Rank technical assessments: open for the developer's next rank only, until passed. */
  async rankAssessments(userId: string) {
    const profile = await this.prisma.developerProfile.findUnique({ where: { userId }, select: { rank: { select: { level: true } } } });
    if (!profile) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Developer profile not found");
    const rows = await this.prisma.assessment.findMany({
      where: {
        purpose: "RANK_TECHNICAL", status: "PUBLISHED", isActive: true,
        ...(!this.runner.available ? { kind: "MULTIPLE_CHOICE" as const } : {}),
      },
      include: { targetRank: { select: { code: true, title: true, level: true } } },
      orderBy: { targetRank: { level: "asc" } },
    });
    const passed = await this.prisma.assessmentAttempt.findMany({
      where: { userId, status: "SCORED", passed: true, assessment: { purpose: "RANK_TECHNICAL" } },
      select: { assessment: { select: { targetRankId: true } } },
    });
    const passedIds = new Set(passed.map((p) => p.assessment.targetRankId));
    return rows.map((a) => ({
      id: a.id,
      title: a.title,
      kind: a.kind,
      timeLimitSeconds: a.timeLimitSeconds,
      passingScore: a.passingScore,
      targetRank: a.targetRank,
      passed: passedIds.has(a.targetRankId),
      open: a.targetRank!.level === profile.rank.level + 1 && !passedIds.has(a.targetRankId),
    }));
  }

  // ───────────── Internals ─────────────

  private async loadAssessment(id: number): Promise<AssessmentWithTarget> {
    const assessment = await this.prisma.assessment.findUnique({
      where: { id },
      include: {
        skill: { select: { id: true, code: true, name: true, isActive: true, category: { select: { isActive: true } } } },
        targetRank: { select: { id: true, code: true, title: true, level: true } },
      },
    });
    if (!assessment || assessment.status !== "PUBLISHED" || !assessment.isActive) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Assessment not found");
    return assessment;
  }

  private async assertRankAssessmentEligible(userId: string, assessment: AssessmentWithTarget): Promise<void> {
    const profile = await this.prisma.developerProfile.findUniqueOrThrow({ where: { userId }, select: { rank: { select: { level: true } } } });
    if (!assessment.targetRank || assessment.targetRank.level !== profile.rank.level + 1) {
      throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, "NOT_ELIGIBLE", "This assessment is for a different rank than your next one");
    }
    const [passed, recent] = await Promise.all([
      this.prisma.assessmentAttempt.count({ where: { userId, assessment: { targetRankId: assessment.targetRankId }, status: "SCORED", passed: true } }),
      this.prisma.assessmentAttempt.count({ where: { userId, assessment: { targetRankId: assessment.targetRankId }, startedAt: { gte: new Date(Date.now() - DAY_MS) } } }),
    ]);
    if (passed > 0) throw new ApiError(HttpStatus.CONFLICT, "ALREADY_PASSED", "You have already passed this assessment");
    if (recent >= assessment.maxAttemptsPerDay) {
      throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, "NOT_ELIGIBLE", `Up to ${assessment.maxAttemptsPerDay} attempts per 24 hours`);
    }
  }

  private isExpired(attempt: Pick<AssessmentAttempt, "expiresAt">): boolean {
    return attempt.expiresAt !== null && Date.now() > attempt.expiresAt.getTime() + SUBMIT_GRACE_MS;
  }

  private scoreChoices(a: Assessment & { questions: Array<{ id: number; points: number; multiple: boolean; options: Prisma.JsonValue; correctOptionIds: Prisma.JsonValue }> }, dto: SubmitAttemptDto) {
    if (dto.code !== undefined) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This assessment takes answers, not code");
    const answers = dto.answers ?? [];
    try {
      const result = scoreMultipleChoice(
        a.questions.map((q) => ({
          id: q.id,
          points: q.points,
          multiple: q.multiple,
          optionIds: (q.options as Array<{ id: string }>).map((o) => o.id),
          correctOptionIds: q.correctOptionIds as string[],
        })),
        answers,
        a.passingScore,
      );
      return {
        score: result.score,
        passed: result.passed,
        submission: { answers: answers.map((x) => ({ questionId: x.questionId, optionIds: x.optionIds })) },
        // Per-question correctness only: the correct options are not revealed (keeps the bank reusable).
        result: { earnedPoints: result.earnedPoints, totalPoints: result.totalPoints, questions: result.questions },
      };
    } catch (error) {
      if (error instanceof AnswerValidationError) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", error.message);
      throw error;
    }
  }

  /** Cheap checks before an attempt is claimed: shape, runner availability, length limit. */
  private assertCodeSubmission(a: Assessment, dto: SubmitAttemptDto): asserts dto is SubmitAttemptDto & { code: string } {
    if (dto.answers !== undefined || dto.code === undefined || dto.code.trim().length === 0) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This assessment takes source code in the `code` field");
    }
    if (!this.runner.available) throw new ApiError(HttpStatus.SERVICE_UNAVAILABLE, "RUNNER_UNAVAILABLE", "The code runner is unavailable right now");
    const practical = a.practical as unknown as PracticalContent;
    if (dto.code.length > (practical.maxSourceLength ?? 20000)) {
      throw new ApiError(400, "VALIDATION_FAILED", "Source exceeds the assessment length limit.");
    }
  }

  /**
   * Marks the attempt as being scored. Only one request holds the claim; a claim
   * older than SCORING_CLAIM_TTL_MS (a crashed request) may be taken over.
   */
  private async claimForScoring(attemptId: string): Promise<Date> {
    const now = Date.now();
    const staleBefore = new Date(now - SCORING_CLAIM_TTL_MS);
    // Millisecond precision matches the column (timestamptz(3)), so the release below can match it exactly.
    const claimedAt = new Date(now);
    const claimed = await this.prisma.assessmentAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS", OR: [{ scoringStartedAt: null }, { scoringStartedAt: { lt: staleBefore } }] },
      data: { scoringStartedAt: claimedAt },
    });
    if (claimed.count !== 1) {
      throw new ApiError(HttpStatus.CONFLICT, "SUBMISSION_IN_PROGRESS", "This attempt is already being scored. Wait for the result.");
    }
    return claimedAt;
  }

  /**
   * Releases this request's claim only. If the claim went stale and another
   * request took it over, the timestamp no longer matches and nothing changes.
   */
  private async releaseScoringClaim(attemptId: string, claimedAt: Date): Promise<void> {
    await this.prisma.assessmentAttempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS", scoringStartedAt: claimedAt },
      data: { scoringStartedAt: null },
    });
  }

  private async scoreCode(a: Assessment, dto: SubmitAttemptDto & { code: string }, userId: string) {
    const practical = a.practical as unknown as PracticalContent;
    const outcome = await this.runner.run({
      code: dto.code,
      functionName: practical.functionName,
      inputs: practical.tests.map((t) => t.input),
      timeoutMs: PER_CALL_TIMEOUT_MS,
      owner: userId,
    });
    if (outcome.kind === "busy") {
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        "RUNNER_BUSY",
        outcome.reason === "owner-busy" ? "Your previous code submission is still running. Wait for it to finish." : "The code runner is busy. Try again in a minute.",
        { reason: outcome.reason },
      );
    }
    if (outcome.kind === "runner-error" && /unavailable|disabled/i.test(outcome.message)) {
      throw new ApiError(HttpStatus.SERVICE_UNAVAILABLE, "RUNNER_UNAVAILABLE", outcome.message);
    }

    // Comparison happens here, in the API: the sandbox never saw the expected values.
    const tests: PracticalTestResult[] = practical.tests.map((test, index) => {
      const run = outcome.kind === "ok" ? outcome.results[index] : undefined;
      const passed = run?.ok === true && run.actual === canonical(test.expected);
      const base = { index, hidden: test.hidden, passed };
      if (test.hidden) return base; // hidden tests: pass/fail only
      return {
        ...base,
        input: test.input,
        expected: test.expected,
        ...(run?.ok ? { actual: run.actual } : run ? { error: run.error } : {}),
      };
    });
    const { score, passed } = scorePractical(tests.map((test, i) => ({ ...test, points: practical.tests[i]?.points })), a.passingScore);
    return {
      score,
      passed,
      submission: { code: dto.code },
      result: {
        runner: outcome.kind,
        ...(outcome.kind === "compile-error" || outcome.kind === "runner-error" ? { message: outcome.message } : {}),
        ...(outcome.kind === "timeout" ? { message: "Time limit exceeded" } : {}),
        tests,
      },
    };
  }
}

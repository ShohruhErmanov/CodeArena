import { HttpStatus, Injectable } from "@nestjs/common";
import type { PracticeTrack, Prisma } from "../../generated/prisma/client.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CodeRunner } from "../assessments/runner/code-runner.js";
import { XpLedgerService } from "../xp/xp-ledger.service.js";
import { effectiveChecks, isJavaScript, parseChecks, publicRequirements, type Check } from "./domain/checks.js";
import { canBypassLocks, challengeState, practiceRewardKey, type ChallengeState } from "./domain/progress.js";
import { evaluateSolution, type CheckOutcome } from "./domain/validator.js";
import type { SubmitSolutionDto } from "./dto/practice.dto.js";
import { gradeJavaScript, jsProgram, readReport } from "./javascript/js-grader.js";
import { gradeReact, reactProgram } from "./react/react-grader.js";
import { challengeText, lessonText, outcomesText, requirementsText } from "./practice-i18n.js";

/** Public challenge fields. `checks` is never selected for a response. */
const SUMMARY_SELECT = {
  id: true,
  code: true,
  title: true,
  description: true,
  difficulty: true,
  xpReward: true,
  estimatedMinutes: true,
  sortOrder: true,
  prerequisites: { select: { requiredChallengeId: true } },
} as const satisfies Prisma.PracticeChallengeSelect;

const RECENT_SUBMISSIONS = 10;

/** What the workspace must offer: HTML/CSS editors, a console, a page driven by JavaScript, or a React page. */
function environmentOf(track: PracticeTrack | null, checks: readonly Check[], starterHtml: string): "HTML_CSS" | "JS_CONSOLE" | "JS_DOM" | "REACT" {
  if (!isJavaScript(checks)) return "HTML_CSS";
  if (track === "REACT") return "REACT";
  return starterHtml === "" ? "JS_CONSOLE" : "JS_DOM";
}

/**
 * Practice: catalogue, challenge workspace and submissions. HTML and CSS are validated
 * statically (domain/validator.ts); JavaScript runs in the sandbox container and is
 * graded from its report (javascript/js-grader.ts), and React is compiled and rendered
 * there too (react/react-grader.ts). A passing submission records one
 * completion per user and challenge and grants the challenge's XP once, through the
 * XP ledger, in the same transaction. Failed and repeated submissions grant nothing.
 * Text in responses follows the caller's locale (practice-i18n.ts); grading never does.
 */
@Injectable()
export class PracticeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly xp: XpLedgerService,
    private readonly runner: CodeRunner,
  ) {}

  /** Lessons in curriculum order with every challenge's state for the caller, and overall progress. */
  async catalog(user: RequestUser, locale: Locale = "en") {
    const [lessons, completions] = await Promise.all([
      this.prisma.practiceLesson.findMany({
        orderBy: { number: "asc" },
        select: {
          number: true,
          track: true,
          title: true,
          summary: true,
          status: true,
          note: true,
          challenges: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, select: SUMMARY_SELECT },
        },
      }),
      this.prisma.practiceCompletion.findMany({ where: { userId: user.id }, select: { challengeId: true, xpAwarded: true, completedAt: true } }),
    ]);
    const completedAt = new Map(completions.map((c) => [c.challengeId, c.completedAt]));
    const completed = new Set(completedAt.keys());
    const titles = new Map(lessons.flatMap((l) => l.challenges.map((c) => [c.id, { code: c.code, title: challengeText(locale, c.code, { title: c.title }).title }] as const)));

    let total = 0;
    let available = 0;
    let xpAvailable = 0;
    const lessonViews = lessons.map((lesson) => ({
      number: lesson.number,
      track: lesson.track,
      ...lessonText(locale, lesson),
      status: lesson.status,
      challenges: lesson.challenges.map((c) => {
        const prerequisiteIds = c.prerequisites.map((p) => p.requiredChallengeId);
        const state = challengeState(c.id, prerequisiteIds, completed);
        total++;
        xpAvailable += c.xpReward;
        if (state === "AVAILABLE") available++;
        return {
          code: c.code,
          ...challengeText(locale, c.code, { title: c.title, description: c.description }),
          difficulty: c.difficulty,
          xpReward: c.xpReward,
          estimatedMinutes: c.estimatedMinutes,
          state,
          completedAt: completedAt.get(c.id) ?? null,
          prerequisites: prerequisiteIds.map((id) => ({ ...(titles.get(id) ?? { code: "", title: "" }), completed: completed.has(id) })),
        };
      }),
    }));

    return {
      authorAccess: canBypassLocks(user.role),
      progress: {
        total,
        completed: completions.length,
        available,
        xpEarned: completions.reduce((sum, c) => sum + c.xpAwarded, 0),
        xpAvailable,
      },
      lessons: lessonViews,
    };
  }

  /** The workspace for one challenge: instructions, starter code, the requirement list and the caller's progress. */
  async challenge(user: RequestUser, code: string, locale: Locale = "en") {
    const challenge = await this.loadChallenge(code);
    const { state } = await this.assertOpen(user, challenge);
    const [completion, submissions] = await Promise.all([
      this.prisma.practiceCompletion.findUnique({
        where: { userId_challengeId: { userId: user.id, challengeId: challenge.id } },
        select: { completedAt: true, xpAwarded: true },
      }),
      this.prisma.practiceSubmission.findMany({
        where: { userId: user.id, challengeId: challenge.id },
        orderBy: { createdAt: "desc" },
        take: RECENT_SUBMISSIONS,
        select: { id: true, html: true, css: true, js: true, passed: true, passedCount: true, totalCount: true, results: true, createdAt: true },
      }),
    ]);
    const [latest] = submissions;
    const checks = parseChecks(challenge.checks);
    return {
      code: challenge.code,
      ...challengeText(locale, challenge.code, {
        title: challenge.title,
        description: challenge.description,
        learningObjective: challenge.learningObjective,
        instructions: challenge.instructions,
      }),
      difficulty: challenge.difficulty,
      starterHtml: challenge.starterHtml,
      starterCss: challenge.starterCss,
      starterJs: challenge.starterJs,
      environment: environmentOf(challenge.lesson.track, checks, challenge.starterHtml),
      xpReward: challenge.xpReward,
      estimatedMinutes: challenge.estimatedMinutes,
      lesson: {
        number: challenge.lesson.number,
        title: lessonText(locale, { ...challenge.lesson, summary: "", note: null }).title,
        track: challenge.lesson.track,
      },
      requirements: requirementsText(locale, challenge.code, publicRequirements(checks)),
      state,
      completion,
      latestSubmission: latest ? { ...latest, results: outcomesText(locale, challenge.code, effectiveChecks(checks), latest.results) } : null,
      submissions: submissions.map(({ id, passed, passedCount, totalCount, createdAt }) => ({ id, passed, passedCount, totalCount, createdAt })),
      prerequisites: challenge.prerequisites.map((p) => ({
        code: p.requiredChallenge.code,
        title: challengeText(locale, p.requiredChallenge.code, { title: p.requiredChallenge.title }).title,
      })),
    };
  }

  /**
   * Validates a solution and records it. On the first passing submission of a challenge
   * the completion row and the XP grant are written in one transaction; the unique
   * (user, challenge) completion and the ledger's idempotency key make later or
   * concurrent passing submissions grant nothing.
   */
  async submit(user: RequestUser, code: string, dto: SubmitSolutionDto, ip: string | null, locale: Locale = "en") {
    const challenge = await this.loadChallenge(code);
    await this.assertOpen(user, challenge);

    const checks = parseChecks(challenge.checks);
    const scripted = isJavaScript(checks);
    const js = dto.js ?? "";
    if (!scripted && js.length > 0) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This challenge takes HTML and CSS only");
    const results = scripted ? await this.gradeScript(user, checks, challenge, js) : evaluateSolution(checks, { html: dto.html, css: dto.css });
    const passedCount = results.filter((r) => r.passed).length;
    const passed = passedCount === results.length;

    const outcome = await this.prisma.$transaction(async (tx) => {
      const submission = await tx.practiceSubmission.create({
        data: {
          userId: user.id,
          challengeId: challenge.id,
          html: scripted ? "" : dto.html,
          css: scripted ? "" : dto.css,
          js,
          passed,
          passedCount,
          totalCount: results.length,
          results: results as unknown as Prisma.InputJsonValue,
        },
        select: { id: true, createdAt: true },
      });
      if (!passed) return { submission, xpAwarded: 0, firstCompletion: false };

      // ON CONFLICT DO NOTHING on (user_id, challenge_id): only the first passing submission completes the challenge.
      const completion = await tx.practiceCompletion.createMany({
        data: [{ userId: user.id, challengeId: challenge.id, submissionId: submission.id, xpAwarded: challenge.xpReward }],
        skipDuplicates: true,
      });
      if (completion.count === 0) return { submission, xpAwarded: 0, firstCompletion: false };

      const xpAwarded = await this.xp.grantOnce(tx, {
        userId: user.id,
        amount: challenge.xpReward,
        source: "PRACTICE_CHALLENGE",
        sourceId: String(challenge.id),
        idempotencyKey: practiceRewardKey(challenge.id, user.id),
      });
      // A new completion without a new grant would mean the ledger and completions disagree: never commit that.
      if (xpAwarded !== challenge.xpReward) throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "This reward was already recorded");
      await this.audit.record(
        {
          actorUserId: user.id,
          action: "PRACTICE_CHALLENGE_COMPLETED",
          entityType: "PracticeChallenge",
          entityId: challenge.code,
          metadata: { submissionId: submission.id, xpAwarded },
          ipAddress: ip,
        },
        tx,
      );
      return { submission, xpAwarded, firstCompletion: true };
    });

    const [completion, profile] = await Promise.all([
      this.prisma.practiceCompletion.findUnique({
        where: { userId_challengeId: { userId: user.id, challengeId: challenge.id } },
        select: { completedAt: true, xpAwarded: true },
      }),
      this.prisma.developerProfile.findUnique({ where: { userId: user.id }, select: { xp: true } }),
    ]);
    return {
      submissionId: outcome.submission.id,
      submittedAt: outcome.submission.createdAt,
      passed,
      passedCount,
      totalCount: results.length,
      // Stored in English (above); only the response is localized.
      results: outcomesText(locale, challenge.code, effectiveChecks(checks), results),
      xpAwarded: outcome.xpAwarded,
      firstCompletion: outcome.firstCompletion,
      alreadyCompleted: passed && !outcome.firstCompletion,
      completion,
      totalXp: profile?.xp ?? null,
    };
  }

  /**
   * Runs a JavaScript or React solution in the sandbox and grades it. Throws, and so records
   * nothing, when the sandbox did not run the code: that is not a failed attempt.
   */
  private async gradeScript(user: RequestUser, checks: Check[], challenge: { starterHtml: string; lesson: { track: PracticeTrack | null } }, code: string): Promise<CheckOutcome[]> {
    const unavailable = () => new ApiError(HttpStatus.SERVICE_UNAVAILABLE, "RUNNER_UNAVAILABLE", "The code runner is unavailable right now");
    if (!this.runner.available) throw unavailable();
    const { starterHtml } = challenge;
    const react = challenge.lesson.track === "REACT";
    const program = react ? reactProgram(checks, { code, html: starterHtml }, user.id) : jsProgram(checks, { code, html: starterHtml === "" ? null : starterHtml }, user.id);
    const outcome = await this.runner.runProgram(program);
    if (outcome.kind === "busy") {
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        "RUNNER_BUSY",
        outcome.reason === "owner-busy" ? "Your previous code submission is still running. Wait for it to finish." : "The code runner is busy. Try again in a minute.",
        { reason: outcome.reason },
      );
    }
    const report = readReport(outcome);
    if (!report) throw unavailable();
    return react ? gradeReact(checks, code, report) : gradeJavaScript(checks, code, report);
  }

  private async loadChallenge(code: string) {
    const challenge = await this.prisma.practiceChallenge.findFirst({
      where: { code, isActive: true, lesson: { status: "ACTIVE" } },
      select: {
        id: true,
        code: true,
        title: true,
        description: true,
        difficulty: true,
        learningObjective: true,
        instructions: true,
        starterHtml: true,
        starterCss: true,
        starterJs: true,
        checks: true,
        xpReward: true,
        estimatedMinutes: true,
        lesson: { select: { number: true, title: true, track: true } },
        prerequisites: { select: { requiredChallengeId: true, requiredChallenge: { select: { code: true, title: true } } } },
      },
    });
    if (!challenge) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Challenge not found");
    return challenge;
  }

  /** Locked challenges cannot be opened or submitted, except by content authors testing them. */
  private async assertOpen(
    user: RequestUser,
    challenge: { id: number; prerequisites: Array<{ requiredChallengeId: number; requiredChallenge: { code: string } }> },
  ): Promise<{ state: ChallengeState }> {
    const ids = [challenge.id, ...challenge.prerequisites.map((p) => p.requiredChallengeId)];
    const done = await this.prisma.practiceCompletion.findMany({ where: { userId: user.id, challengeId: { in: ids } }, select: { challengeId: true } });
    const state = challengeState(challenge.id, challenge.prerequisites.map((p) => p.requiredChallengeId), new Set(done.map((d) => d.challengeId)));
    if (state === "LOCKED" && !canBypassLocks(user.role)) {
      throw new ApiError(HttpStatus.FORBIDDEN, "CHALLENGE_LOCKED", "Complete the prerequisite challenges first", {
        prerequisites: challenge.prerequisites.map((p) => p.requiredChallenge.code),
      });
    }
    return { state };
  }
}

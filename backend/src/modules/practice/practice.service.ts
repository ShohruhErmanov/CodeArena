import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type PracticeTrack } from "../../generated/prisma/client.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EDUCATION_REWARDS } from "../../config/economy.js";
import { AuditService } from "../audit/audit.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { CodeRunner } from "../assessments/runner/code-runner.js";
import { XpLedgerService } from "../xp/xp-ledger.service.js";
import { effectiveChecks, isJavaScript, isQuiz, parseChecks, publicQuestions, publicRequirements, type Check } from "./domain/checks.js";
import { canBypassLocks, challengeState, practiceRewardKey, type ChallengeState } from "./domain/progress.js";
import { checklistItems } from "./domain/checklist.js";
import { gradeQuiz, parseAnswers, QuizAnswersError } from "./domain/quiz.js";
import { evaluateSolution, type CheckOutcome } from "./domain/validator.js";
import type { SubmitSolutionDto } from "./dto/practice.dto.js";
import { gradeJavaScript, jsProgram, readReport } from "./javascript/js-grader.js";
import { expressProgram } from "./express/express-grader.js";
import { nodeProgram } from "./node/node-grader.js";
import { gradeReact, reactProgram } from "./react/react-grader.js";
import { challengeText, lessonText, localizedContent, outcomesText, questionsText, requirementsText } from "./practice-i18n.js";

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

/** The kind a backend challenge is labelled with (stored in practice_challenges.translations). */
function kindOf(translations: Prisma.JsonValue | null): string | null {
  if (typeof translations !== "object" || translations === null || Array.isArray(translations)) return null;
  const kind = translations["kind"];
  return typeof kind === "string" ? kind : null;
}

type Environment = "HTML_CSS" | "JS_CONSOLE" | "JS_DOM" | "REACT" | "NODE" | "QUIZ";

/** What the workspace must offer: HTML/CSS editors, a console, a page driven by JavaScript, a React page, a Node.js program or a quiz form. */
function environmentOf(track: PracticeTrack | null, checks: readonly Check[], starterHtml: string): Environment {
  if (isQuiz(checks)) return "QUIZ";
  if (!isJavaScript(checks)) return "HTML_CSS";
  if (track === "REACT") return "REACT";
  if (track === "BACKEND" || track === "EXPRESS") return "NODE";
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
    private readonly wallets: WalletService,
    private readonly runner: CodeRunner,
  ) {}

  /** Lessons in curriculum order with every challenge's state for the caller, and overall progress. */
  async catalog(user: RequestUser, locale: Locale = "en") {
    const [lessons, completions, kinds, withContent] = await Promise.all([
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
      // Only the kind is read from the translations JSON, not the whole uz/ru text.
      this.prisma.$queryRaw<Array<{ code: string; kind: string | null }>>`SELECT code, translations->>'kind' AS kind FROM practice_challenges WHERE translations IS NOT NULL AND is_active`,
      this.prisma.practiceLesson.findMany({ where: { content: { not: Prisma.DbNull } }, select: { number: true } }),
    ]);
    const kindByCode = new Map(kinds.map((k) => [k.code, k.kind]));
    const hasContent = new Set(withContent.map((l) => l.number));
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
      hasContent: hasContent.has(lesson.number),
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
          kind: kindByCode.get(c.code) ?? null,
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
        select: { id: true, html: true, css: true, js: true, answers: true, passed: true, passedCount: true, totalCount: true, results: true, createdAt: true },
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
      kind: kindOf(challenge.translations),
      // Quizzes only: the questions and options, never the right answers.
      questions: questionsText(locale, challenge.code, publicQuestions(checks)),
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
    const quiz = isQuiz(checks);
    const scripted = isJavaScript(checks);
    const js = dto.js ?? "";
    if (quiz && (js.length > 0 || dto.html.length > 0 || dto.css.length > 0)) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This challenge takes answers only");
    if (!quiz && dto.answers !== undefined) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This challenge takes code only");
    if (!scripted && !quiz && js.length > 0) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "This challenge takes HTML and CSS only");
    const answers = quiz ? this.readAnswers(dto.answers, checks) : null;
    const results = answers
      ? gradeQuiz(checks, answers)
      : scripted
        ? await this.gradeScript(user, checks, challenge, js)
        : evaluateSolution(checks, { html: dto.html, css: dto.css });
    const passedCount = results.filter((r) => r.passed).length;
    const passed = passedCount === results.length;

    const outcome = await this.prisma.$transaction(async (tx) => {
      const submission = await tx.practiceSubmission.create({
        data: {
          userId: user.id,
          challengeId: challenge.id,
          html: scripted || quiz ? "" : dto.html,
          css: scripted || quiz ? "" : dto.css,
          js,
          ...(answers ? { answers } : {}),
          passed,
          passedCount,
          totalCount: results.length,
          results: results as unknown as Prisma.InputJsonValue,
        },
        select: { id: true, createdAt: true },
      });
      if (!passed) return { submission, xpAwarded: 0, coinsAwarded: 0, firstCompletion: false };

      // ON CONFLICT DO NOTHING on (user_id, challenge_id): only the first passing submission completes the challenge.
      const completion = await tx.practiceCompletion.createMany({
        data: [{ userId: user.id, challengeId: challenge.id, submissionId: submission.id, xpAwarded: challenge.xpReward }],
        skipDuplicates: true,
      });
      if (completion.count === 0) return { submission, xpAwarded: 0, coinsAwarded: 0, firstCompletion: false };

      const xpAwarded = await this.xp.grantOnce(tx, {
        userId: user.id,
        amount: challenge.xpReward,
        source: "PRACTICE_CHALLENGE",
        sourceId: String(challenge.id),
        idempotencyKey: practiceRewardKey(challenge.id, user.id),
      });
      // A new completion without a new grant would mean the ledger and completions disagree: never commit that.
      if (xpAwarded !== challenge.xpReward) throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "This reward was already recorded");
      const coinsAwarded = await this.payFor(tx, user.id, challenge);
      await this.audit.record(
        {
          actorUserId: user.id,
          action: "PRACTICE_CHALLENGE_COMPLETED",
          entityType: "PracticeChallenge",
          entityId: challenge.code,
          metadata: { submissionId: submission.id, xpAwarded, coinsAwarded },
          ipAddress: ip,
        },
        tx,
      );
      return { submission, xpAwarded, coinsAwarded, firstCompletion: true };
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
      coinsAwarded: outcome.coinsAwarded,
      firstCompletion: outcome.firstCompletion,
      alreadyCompleted: passed && !outcome.firstCompletion,
      completion,
      totalXp: profile?.xp ?? null,
    };
  }

  /** Coins for a first completion: the challenge itself, a bonus for getting it right at once, and the finished lesson. */
  private async payFor(tx: Prisma.TransactionClient, userId: string, challenge: { id: number; code: string; title: string; xpReward: number; lessonId: number }): Promise<number> {
    const { coinsPerXp, firstTryPercent, lessonCompleted } = EDUCATION_REWARDS;
    const { id, code, title: description, lessonId } = challenge;
    const reward = challenge.xpReward * coinsPerXp;
    let coins = await this.wallets.earn(tx, "EDUCATION_REWARD", { userId, amount: reward, source: "PRACTICE_CHALLENGE", code, description, key: `practice:${id}:${userId}` });
    if ((await tx.practiceSubmission.count({ where: { userId, challengeId: id } })) === 1) {
      coins += await this.wallets.earn(tx, "EDUCATION_REWARD", { userId, amount: Math.ceil((reward * firstTryPercent) / 100), source: "PRACTICE_FIRST_TRY", code, description, key: `practice-first-try:${id}:${userId}` });
    }
    // Asked after the wallet is locked: of two last challenges completed at once, the later one sees the other.
    const open = await tx.practiceChallenge.count({ where: { lessonId, isActive: true, completions: { none: { userId } } } });
    if (open === 0) {
      const lesson = await tx.practiceLesson.findUniqueOrThrow({ where: { id: lessonId }, select: { number: true, title: true } });
      coins += await this.wallets.earn(tx, "EDUCATION_REWARD", { userId, amount: lessonCompleted, source: "PRACTICE_LESSON", code: String(lesson.number), description: lesson.title ?? `Lesson ${lesson.number}`, key: `practice-lesson:${lessonId}:${userId}` });
    }
    return coins;
  }

  /**
   * Runs a JavaScript or React solution in the sandbox and grades it. Throws, and so records
   * nothing, when the sandbox did not run the code: that is not a failed attempt.
   */
  private async gradeScript(user: RequestUser, checks: Check[], challenge: { starterHtml: string; lesson: { track: PracticeTrack | null } }, code: string): Promise<CheckOutcome[]> {
    const unavailable = () => new ApiError(HttpStatus.SERVICE_UNAVAILABLE, "RUNNER_UNAVAILABLE", "The code runner is unavailable right now");
    if (!this.runner.available) throw unavailable();
    const { starterHtml } = challenge;
    const { track } = challenge.lesson;
    const react = track === "REACT";
    const program = react
      ? reactProgram(checks, { code, html: starterHtml }, user.id)
      : track === "BACKEND"
        ? nodeProgram(checks, code, user.id)
        : track === "EXPRESS"
          ? expressProgram(checks, code, user.id)
          : jsProgram(checks, { code, html: starterHtml === "" ? null : starterHtml }, user.id);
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

  private readAnswers(raw: unknown, checks: readonly Check[]): Record<string, string> {
    try {
      return parseAnswers(raw ?? {}, checks);
    } catch (error) {
      if (error instanceof QuizAnswersError) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "The quiz answers are not valid", { reason: error.message });
      throw error;
    }
  }

  /**
   * A lesson's study text in the caller's language. Opens once the lesson's first challenge
   * is unlocked (content authors always), like the challenges themselves.
   */
  async lessonContent(user: RequestUser, number: number, locale: Locale = "en") {
    const lesson = await this.prisma.practiceLesson.findFirst({
      where: { number, status: "ACTIVE", content: { not: Prisma.DbNull } },
      select: {
        number: true,
        track: true,
        title: true,
        summary: true,
        note: true,
        content: true,
        challenges: { where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 1, select: { id: true, prerequisites: { select: { requiredChallengeId: true } } } },
      },
    });
    const content = lesson ? localizedContent(lesson.content, locale) : null;
    if (!lesson || content === null) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Lesson not found");
    const [first] = lesson.challenges;
    if (first && !canBypassLocks(user.role)) {
      const required = first.prerequisites.map((p) => p.requiredChallengeId);
      const done = await this.prisma.practiceCompletion.findMany({ where: { userId: user.id, challengeId: { in: required } }, select: { challengeId: true } });
      if (challengeState(first.id, required, new Set(done.map((d) => d.challengeId))) === "LOCKED") {
        throw new ApiError(HttpStatus.FORBIDDEN, "LESSON_LOCKED", "Complete the previous lesson first");
      }
    }
    const { title, summary } = lessonText(locale, lesson);
    return { number: lesson.number, track: lesson.track, title, summary, content };
  }

  /**
   * Course-level study materials of a track (overview, teacher guide, checklist), in the
   * caller's language. A checklist whose items can be ticked comes with the caller's marks.
   */
  async materials(user: RequestUser, track: PracticeTrack, locale: Locale = "en") {
    const rows = await this.prisma.practiceMaterial.findMany({ where: { track }, orderBy: { sortOrder: "asc" }, select: { code: true, kind: true, content: true } });
    const items = rows.flatMap((row) => checklistItems(row.content));
    const marks = items.length === 0 ? [] : await this.prisma.practiceChecklistMark.findMany({ where: { userId: user.id, itemCode: { in: items } }, select: { itemCode: true } });
    const marked = new Set(marks.map((m) => m.itemCode));
    return rows.flatMap((row) => {
      const content = localizedContent(row.content, locale);
      if (content === null) return [];
      const own = checklistItems(row.content);
      return [{ code: row.code, kind: row.kind, ...content, ...(own.length === 0 ? {} : { marked: own.filter((code) => marked.has(code)) }) }];
    });
  }

  /** Ticks or clears one checklist item for the caller: a personal note that grants no XP and unlocks nothing. */
  async markChecklistItem(user: RequestUser, itemCode: string, done: boolean) {
    const checklists = await this.prisma.practiceMaterial.findMany({ where: { kind: "STUDENT_CHECKLIST" }, select: { content: true } });
    if (!checklists.some((row) => checklistItems(row.content).includes(itemCode))) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Checklist item not found");
    if (done) await this.prisma.practiceChecklistMark.createMany({ data: [{ userId: user.id, itemCode }], skipDuplicates: true });
    else await this.prisma.practiceChecklistMark.deleteMany({ where: { userId: user.id, itemCode } });
    return { code: itemCode, done };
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
        translations: true,
        xpReward: true,
        estimatedMinutes: true,
        lessonId: true,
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

import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import type { ApplicationState, EmploymentLevel, HiringStage } from "../../generated/prisma/enums.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { DECISION, RULE_VERSION, SUBMISSIONS_PER_PART } from "../../config/recruitment.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { inLocale, type Text } from "../companies/text.js";
import { NotificationsService, type NotificationType } from "../notifications/notifications.service.js";
import { CodeGrader } from "../practice/grading/code-grader.js";
import { localizeDetail } from "../practice/practice-i18n.js";
import { findTask, gradedPart } from "./content/index.js";
import { eligibility, type CareerFacts, type ResumeContent } from "./domain/evidence.js";
import { bySkill, reapplyAt, tracksFor, weakSkills } from "./domain/feedback.js";
import { canMove, hasEnded, isWalkable, pathAfter, stateOf } from "./domain/machine.js";
import { decide, isAnswerTo, partOf, type Answer, type Decision } from "./domain/scoring.js";
import { answerAll, begin, bestOf, currentView, isTaskStage, questionsOf, shown, summaryOf, taskScore, type Evidence, type TaskEvidence } from "./domain/stage.js";
import type { AnswersDto, SubmissionDto } from "./dto/recruitment.dto.js";
import { certificatesIn } from "../assessments/assessment-i18n.js";
import { ResumeService } from "./resume.service.js";

type Tx = Prisma.TransactionClient;

const APPLICATION = {
  vacancy: { include: { company: { include: { people: { orderBy: { sortOrder: "asc" } } } }, skills: { orderBy: { sortOrder: "asc" }, include: { skill: { select: { code: true, name: true } } } } } },
  stages: { orderBy: { position: "asc" } },
} satisfies Prisma.JobApplicationInclude;
type Application = Prisma.JobApplicationGetPayload<{ include: typeof APPLICATION }>;
type Vacancy = Application["vacancy"];
type Stage = Application["stages"][number];

/** What stands in `job_applications.outcome`. */
interface Outcome extends Decision { ruleVersion: number; weakSkills: string[]; /** Vacancy the offer is for. */ offered: string | null }

const conflict = (code: ConstructorParameters<typeof ApiError>[1], message: string, details?: unknown) => new ApiError(HttpStatus.CONFLICT, code, message, details);
const evidenceOf = (stage: Stage) => stage.evidence as unknown as Evidence | null;
const json = (value: unknown) => value as Prisma.InputJsonValue;
const ENDED: ApplicationState[] = ["OFFER_ACCEPTED", "OFFER_DECLINED", "REJECTED", "WITHDRAWN"];
const OUTCOME_MESSAGE = { OFFER_PENDING: "APPLICATION_OFFER", REJECTED: "APPLICATION_REJECTED" } as const;

/**
 * Job applications. The state moves only along domain/machine.ts, every score comes from the server, and what was right or
 * wrong stays in the evidence column. Others' applications answer 404.
 */
@Injectable()
export class ApplicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly resumes: ResumeService,
    private readonly identities: CareerIdentityService,
    private readonly grader: CodeGrader,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  // ─── Reading ───

  async list(userId: string, locale: Locale) {
    const rows = await this.prisma.jobApplication.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100, include: APPLICATION });
    return { fictional: true, applications: rows.map((row) => this.summary(row, locale)) };
  }

  async one(userId: string, id: string, locale: Locale) {
    return this.view(this.prisma, await this.find(this.prisma, userId, id), locale);
  }

  /** How the player stands towards one vacancy, before applying. */
  async standing(userId: string, vacancyCode: string) {
    const vacancy = await this.vacancy(vacancyCode);
    const [{ facts, missing }, latest, employer, reached] = await Promise.all([this.resumes.read(this.prisma, userId), this.latest(this.prisma, userId, vacancyCode), this.identities.employer(this.prisma, userId), this.identities.level(this.prisma, userId)]);
    return {
      open: vacancy.isOpen,
      worksHere: employer === vacancy.companyCode,
      application: latest && { id: latest.id, state: latest.state },
      canApplyAt: latest && hasEnded(latest.state) ? this.waitUntil(latest, facts) : null,
      missing,
      eligibility: this.eligibilityOf(vacancy, facts, reached),
    };
  }

  // ─── The player's own steps ───

  /** Opens a draft, or returns the application that is open already. */
  async create(userId: string, vacancyCode: string, locale: Locale) {
    const vacancy = await this.vacancy(vacancyCode);
    return this.prisma.$transaction(async (tx) => {
      // Two clicks wait for each other here.
      await this.identities.lock(tx, userId);
      const latest = await this.latest(tx, userId, vacancyCode);
      if (latest && !hasEnded(latest.state)) return this.view(tx, await this.find(tx, userId, latest.id), locale);
      this.requireOpen(vacancy);
      await this.requireStranger(tx, userId, vacancy);
      if (latest) {
        const until = this.waitUntil(latest, await this.resumes.facts(tx, userId));
        if (until) throw conflict("REAPPLY_TOO_EARLY", "You can apply for this vacancy again later", { until });
      }
      const { id } = await tx.jobApplication.create({ data: { userId, vacancyCode, attempt: (latest?.attempt ?? 0) + 1 } });
      return this.view(tx, await this.find(tx, userId, id), locale);
    });
  }

  async saveLetter(userId: string, id: string, letter: string, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      this.requireState(application, "DRAFT");
      await tx.jobApplication.update({ where: { id }, data: { letter } });
    });
  }

  async submit(userId: string, id: string, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      // A second click after the first one arrived.
      if (application.submittedAt && !hasEnded(application.state)) return;
      this.requireState(application, "DRAFT");
      const { vacancy } = application;
      this.requireOpen(vacancy);
      await this.requireStranger(tx, userId, vacancy);
      const { content, row, facts, missing } = await this.resumes.read(tx, userId);
      if (missing.length > 0) throw conflict("RESUME_INCOMPLETE", "Finish your CV before you apply", { missing });
      const standing = this.eligibilityOf(vacancy, facts, await this.identities.level(tx, userId));
      if (!standing.level.met) throw conflict("NOT_ELIGIBLE", "This position asks for a higher level: earn it with a review at work", standing);
      if (!standing.eligible) throw conflict("NOT_ELIGIBLE", "Show evidence of more of the required skills first", standing);
      const kinds = vacancy.company.hiringStages;
      if (!isWalkable(kinds)) throw new Error(`The selection of ${vacancy.company.code} cannot be walked: ${kinds.join(", ")}`);
      const unproven = standing.skills.filter((s) => s.required && s.proof === null).map((s) => s.code);
      await this.move(tx, application, ["SUBMITTED"], { submittedAt: new Date(), resume: json(JSON.parse(JSON.stringify({ version: row!.version, content, facts, unproven }))) });
      await tx.applicationStage.createMany({ data: kinds.map((kind, position) => ({ applicationId: id, position, kind, ruleVersion: RULE_VERSION })) });
      await this.notify(tx, application, "APPLICATION_SENT");
      await this.audit.record({ actorUserId: userId, action: "APPLICATION_SUBMITTED", entityType: "JobApplication", entityId: id, metadata: { vacancy: vacancy.code, attempt: application.attempt }, ipAddress: ip }, tx);
    });
  }

  async withdraw(userId: string, id: string, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      if (application.state === "WITHDRAWN") return;
      await this.move(tx, application, ["WITHDRAWN"], { decidedAt: new Date() });
      await this.audit.record({ actorUserId: userId, action: "APPLICATION_WITHDRAWN", entityType: "JobApplication", entityId: id, metadata: { from: application.state }, ipAddress: ip }, tx);
    });
  }

  // ─── The offer (its terms and the contract belong to the module `employment`) ───

  /** Holds the application until the transaction ends and tells what it was offered for; null when it did not end in an offer. */
  async offered(tx: Tx, userId: string, id: string) {
    await tx.$queryRaw`SELECT id FROM job_applications WHERE id = ${id}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
    const { state, outcome } = await this.find(tx, userId, id);
    const { offered, total } = (outcome as unknown as Outcome | null) ?? { offered: null, total: 0 };
    return offered === null ? null : { state, total, vacancyCode: offered };
  }

  /** The offer was answered, or its time is over. */
  async closeOffer(tx: Tx, userId: string, id: string, state: "OFFER_ACCEPTED" | "OFFER_DECLINED"): Promise<void> {
    await this.move(tx, await this.find(tx, userId, id), [state]);
  }

  // ─── The stages ───

  async start(userId: string, id: string, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      const stage = this.nextStage(application);
      if (stage.state === "IN_PROGRESS") return;
      const others = await tx.applicationStage.findMany({ where: { kind: stage.kind, application: { userId }, NOT: { applicationId: id } }, select: { evidence: true } });
      const met = new Set(others.flatMap((o) => shown(o.evidence as unknown as Evidence | null)));
      const evidence = begin(stage.kind, application.vacancy, id, met, this.taskOf(application));
      const state = stateOf(stage.kind, true);
      if (state !== application.state) await this.move(tx, application, [state]);
      await tx.applicationStage.update({ where: { id: stage.id }, data: { state: "IN_PROGRESS", startedAt: new Date(), evidence: json(evidence) } });
    });
  }

  /** All answers of a talk at once. It is scored here and cannot be repeated in this application. */
  async answer(userId: string, id: string, { answers }: AnswersDto, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      const { stage, evidence } = this.running(application);
      if (evidence.type !== "questions") throw conflict("STAGE_WRONG_KIND", "This step expects something else");
      const questions = questionsOf(evidence);
      const given = Object.fromEntries(answers.map((a) => [a.code, a.value])) as Record<string, Answer>;
      if (answers.length !== questions.length || !questions.every((q) => isAnswerTo(q, given[q.code]))) throw new ApiError(HttpStatus.BAD_REQUEST, "ANSWERS_INCOMPLETE", "Answer every question");
      const scored = answerAll(evidence, given);
      await this.finish(tx, application, stage, scored.evidence, scored.score, ip);
    });
  }

  /** One attempt at the code of the present part. The code runs outside the transaction and is recorded only when it did run. */
  async hand(userId: string, id: string, { part, code }: SubmissionDto, locale: Locale) {
    const before = await this.find(this.prisma, userId, id);
    const { evidence } = this.task(before, part);
    this.requireAttemptsLeft(evidence);
    const task = findTask(evidence.task)!;
    const graded = gradedPart(task.parts[part]!);
    const results = await this.grader.grade(userId, graded, { html: "", css: "", js: code });
    const own = new Set(graded.checks.map((c) => c.id));
    const passed = results.filter((r) => own.has(r.id) && r.passed).map((r) => r.id);
    // Only the standard check speaks of the code itself (a syntax error, a stop with an error); the others would tell the answer.
    const failure = results.find((r) => !own.has(r.id) && !r.passed)?.message;
    const view = await this.change(userId, id, locale, async (tx, application) => {
      const current = this.task(application, part);
      this.requireAttemptsLeft(current.evidence);
      current.evidence.parts[part]!.submissions.push({ at: new Date().toISOString(), code, passed, score: Math.round((100 * passed.length) / own.size) });
      await tx.applicationStage.update({ where: { id: current.stage.id }, data: { evidence: json(current.evidence) } });
    });
    return { ...view, codeError: failure === undefined ? null : localizeDetail(locale, failure) };
  }

  async hint(userId: string, id: string, part: number, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      const { stage, evidence } = this.task(application, part);
      if (!findTask(evidence.task)!.parts[part]!.hint) throw conflict("STAGE_WRONG_KIND", "This step expects something else");
      evidence.parts[part]!.hint = true;
      await tx.applicationStage.update({ where: { id: stage.id }, data: { evidence: json(evidence) } });
    });
  }

  /** Closes the present part with its best attempt: on to the next part, or the stage is finished. */
  async next(userId: string, id: string, part: number, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, application) => {
      const { stage, evidence } = this.task(application, part);
      if (!bestOf(evidence.parts[part]!.submissions)) throw conflict("SUBMISSION_REQUIRED", "Hand in your code at least once");
      if (part + 1 < evidence.parts.length) {
        evidence.part = part + 1;
        await tx.applicationStage.update({ where: { id: stage.id }, data: { evidence: json(evidence) } });
      } else await this.finish(tx, application, stage, evidence, taskScore(stage.kind, evidence), ip);
    });
  }

  // ─── Decisions ───

  private async finish(tx: Tx, application: Application, stage: Stage, evidence: Evidence, score: number, ip: string | null) {
    const { id, userId, vacancy } = application;
    await tx.applicationStage.update({ where: { id: stage.id }, data: { state: "COMPLETED", score, evidence: json(evidence), completedAt: new Date() } });
    await this.audit.record({ actorUserId: userId, action: "APPLICATION_STAGE_COMPLETED", entityType: "JobApplication", entityId: id, metadata: { stage: stage.kind, score, ruleVersion: RULE_VERSION }, ipAddress: ip }, tx);

    const done = application.stages.map((s) => (s.id === stage.id ? { ...s, score, evidence: json(evidence) as Stage["evidence"] } : s));
    const next = done.find((s) => s.position === stage.position + 1)?.kind ?? null;
    const refused = stage.kind === "SCREENING" && score < DECISION.screening;
    if (next !== null && !refused) {
      await this.move(tx, application, pathAfter(stage.kind, next, true));
      if (stage.kind === "SCREENING") await this.notify(tx, application, "APPLICATION_SHORTLISTED");
      return;
    }
    const outcome = await this.outcome(tx, application, done, refused);
    const path = pathAfter(stage.kind, null, outcome.offered !== null);
    await this.move(tx, application, path, { decidedAt: new Date(), outcome: json(outcome) });
    await this.notify(tx, application, OUTCOME_MESSAGE[path.at(-1) as keyof typeof OUTCOME_MESSAGE]);
    await this.audit.record({ actorUserId: userId, action: "APPLICATION_DECIDED", entityType: "JobApplication", entityId: id, metadata: { vacancy: vacancy.code, result: outcome.result, total: outcome.total, ruleVersion: RULE_VERSION }, ipAddress: ip }, tx);
  }

  private async outcome(tx: Tx, { resume, vacancy }: Application, stages: readonly Stage[], refused: boolean): Promise<Outcome> {
    const scored = stages.filter((s) => s.score !== null).map((s) => ({ kind: s.kind, score: s.score! }));
    // Whoever has a higher level is not sent back to an internship.
    const internship = vacancy.kind === "INTERNSHIP" || vacancy.level !== "JUNIOR" ? null : await tx.vacancy.findFirst({ where: { companyCode: vacancy.companyCode, role: vacancy.role, kind: "INTERNSHIP", isOpen: true }, select: { code: true } });
    const decision: Decision = refused
      ? { result: "REJECTED", total: scored[0]!.score, parts: [{ part: "screening", score: scored[0]!.score, weight: 100 }], weak: ["screening"] }
      : decide(scored, vacancy.kind, internship !== null);
    const evidence = stages.flatMap((s) => (s.evidence ? [{ kind: s.kind, evidence: evidenceOf(s)! }] : []));
    const answered = evidence.flatMap(({ evidence: e }) => (e.type === "questions" ? [e] : []));
    const weak = weakSkills(
      bySkill(answered.flatMap(questionsOf), Object.assign({}, ...answered.map((e) => e.points ?? {}))),
      evidence.flatMap(({ kind, evidence: e }) => (e.type === "task" ? [{ skill: findTask(e.task)!.skill, score: taskScore(kind, e) }] : [])),
      (resume as { unproven?: string[] } | null)?.unproven ?? [],
    );
    const offered = decision.result === "JOB" || vacancy.kind === decision.result ? vacancy.code : decision.result === "INTERNSHIP" ? internship!.code : null;
    return { ...decision, ruleVersion: RULE_VERSION, weakSkills: weak, offered };
  }

  // ─── Helpers ───

  /** Holds the application until the transaction ends, changes it and shows it anew. */
  private async change(userId: string, id: string, locale: Locale, work: (tx: Tx, application: Application) => Promise<void>) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM job_applications WHERE id = ${id}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
      await work(tx, await this.find(tx, userId, id));
      return this.view(tx, await this.find(tx, userId, id), locale);
    });
  }

  private async find(db: Tx, userId: string, id: string): Promise<Application> {
    const row = await db.jobApplication.findFirst({ where: { id, userId }, include: APPLICATION });
    if (!row) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Application not found");
    return row;
  }

  private latest(db: Tx, userId: string, vacancyCode: string) {
    return db.jobApplication.findFirst({ where: { userId, vacancyCode }, orderBy: { attempt: "desc" } });
  }

  private async vacancy(code: string): Promise<Vacancy> {
    const row = await this.prisma.vacancy.findFirst({ where: { code, company: { isActive: true } }, include: APPLICATION.vacancy.include });
    if (!row) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Vacancy not found");
    return row;
  }

  /** Every step of the way must be legal, also those that pass in one moment. */
  private async move(tx: Tx, { id, state }: Application, path: readonly ApplicationState[], data: Prisma.JobApplicationUpdateManyMutationInput = {}) {
    let from = state;
    for (const to of path) {
      if (!canMove(from, to)) throw conflict("APPLICATION_WRONG_STATE", "This is not possible at the present step of the application", { state });
      from = to;
    }
    const { count } = await tx.jobApplication.updateMany({ where: { id, state }, data: { ...data, state: from } });
    if (count !== 1) throw conflict("CONCURRENT_UPDATE", "Another request changed this data at the same time. Try again.");
  }

  private requireState({ state }: Application, expected: ApplicationState) {
    if (state !== expected) throw conflict("APPLICATION_WRONG_STATE", "This is not possible at the present step of the application", { state });
  }

  private requireOpen({ isOpen }: { isOpen: boolean }) {
    if (!isOpen) throw conflict("VACANCY_CLOSED", "This vacancy is closed");
  }

  /** Another position in one's own company is no application from outside. */
  private async requireStranger(tx: Tx, userId: string, { companyCode }: Vacancy) {
    if ((await this.identities.employer(tx, userId)) === companyCode) throw conflict("ALREADY_EMPLOYED", "You already work at this company");
  }

  private requireAttemptsLeft({ part, parts }: TaskEvidence) {
    if (parts[part]!.submissions.length >= SUBMISSIONS_PER_PART) throw conflict("NO_ATTEMPTS_LEFT", "You have used every attempt for this part");
  }

  /** The stage that waits or runs; the state of the application must agree with it. */
  private nextStage(application: Application): Stage {
    const stage = application.stages.find((s) => s.state !== "COMPLETED");
    if (!stage || application.state !== stateOf(stage.kind, stage.state === "IN_PROGRESS")) throw conflict("APPLICATION_WRONG_STATE", "This is not possible at the present step of the application", { state: application.state });
    return stage;
  }

  private running(application: Application): { stage: Stage; evidence: Evidence } {
    const stage = this.nextStage(application);
    const evidence = evidenceOf(stage);
    if (stage.state !== "IN_PROGRESS" || !evidence) throw conflict("STAGE_NOT_STARTED", "Start this step first");
    return { stage, evidence };
  }

  private task(application: Application, part: number): { stage: Stage; evidence: TaskEvidence } {
    const { stage, evidence } = this.running(application);
    if (evidence.type !== "task") throw conflict("STAGE_WRONG_KIND", "This step expects something else");
    if (evidence.part !== part) throw conflict("STAGE_WRONG_PART", "This part is not open now", { part: evidence.part });
    return { stage, evidence };
  }

  private taskOf({ stages }: Application): string | null {
    const assessment = stages.find((s) => s.kind === "ASSESSMENT");
    const evidence = assessment && evidenceOf(assessment);
    return evidence?.type === "task" ? evidence.task : null;
  }

  private waitUntil({ state, submittedAt, decidedAt, updatedAt, outcome }: { state: ApplicationState; submittedAt: Date | null; decidedAt: Date | null; updatedAt: Date; outcome: unknown }, facts: CareerFacts) {
    // A draft thrown away costs nothing, and neither does an offer, whatever became of it.
    return submittedAt && state !== "OFFER_DECLINED" && state !== "OFFER_ACCEPTED" ? reapplyAt(decidedAt ?? updatedAt, (outcome as Outcome | null)?.weakSkills ?? [], facts, new Date()) : null;
  }

  private eligibilityOf({ kind, level, skills }: Vacancy, facts: CareerFacts, reached: EmploymentLevel) {
    return eligibility(kind, skills.map((s) => ({ code: s.skill.code, name: s.skill.name, level: s.level, required: s.isRequired, tracks: tracksFor(s.skill.code) })), facts, { asked: level, reached });
  }

  private async notify(tx: Tx, { id, userId, vacancy }: Application, type: NotificationType) {
    const { title } = vacancy.content as unknown as { title: Text };
    await this.notifications.send(tx, { userId, type, params: { application: id, company: vacancy.company.name, vacancy: { ...title } }, dedupeKey: `application:${id}:${type}` });
  }

  /** Who of the company leads a step: the recruiter, the team lead, and in the last talk somebody of another team. */
  private personFor(kind: HiringStage, { people }: Vacancy["company"], locale: Locale) {
    const at = (staffId: string) => people.find((p) => p.staffId === staffId);
    const lead = at("team-lead");
    const person =
      kind === "SCREENING" ? at("recruiter")
      : kind === "FINAL_INTERVIEW" ? people.find((p) => p.departmentCode !== lead?.departmentCode && p.staffId !== null && !["recruiter", "receptionist"].includes(p.staffId))
      : lead;
    if (!person) return null;
    const { name, title } = inLocale(person.content as unknown as { name: Text; title: Text }, locale);
    return { name, title };
  }

  private summary({ id, state, attempt, createdAt, submittedAt, decidedAt, vacancy, stages }: Application, locale: Locale) {
    const { code, role, kind, level, payMin, payMax, ticketBonus, company } = vacancy;
    return {
      id, state, attempt, createdAt, submittedAt, decidedAt,
      vacancy: { code, title: inLocale(vacancy.content as unknown as { title: Text }, locale).title, role, kind, level, pay: { min: payMin, max: payMax, ticketBonus } },
      company: { code: company.code, name: company.name, buildingId: company.buildingId },
      progress: { done: stages.filter((s) => s.state === "COMPLETED").length, of: company.hiringStages.length },
    };
  }

  private async view(db: Tx, application: Application, locale: Locale) {
    const { state, letter, vacancy, stages, userId, resume } = application;
    const outcome = application.outcome as unknown as Outcome | null;
    const running = stages.find((s) => s.state === "IN_PROGRESS");
    const { facts, missing } = await this.resumes.read(db, userId);
    const sent = resume as { version: number; content: ResumeContent; facts?: CareerFacts } | null;
    const offered = outcome?.offered && outcome.offered !== vacancy.code ? await db.vacancy.findUnique({ where: { code: outcome.offered }, select: { code: true, content: true } }) : null;
    const kinds = stages.length > 0 ? stages : vacancy.company.hiringStages.map((kind, position) => ({ kind, position, state: "WAITING" as const, score: null, evidence: null, startedAt: null, completedAt: null }));
    return {
      fictional: true,
      ...this.summary(application, locale),
      letter,
      aiRule: inLocale(vacancy.company.content as unknown as { aiRule: Text }, locale).aiRule,
      /** Only a draft still asks for something. */
      standing: state === "DRAFT" ? { missing, eligibility: this.eligibilityOf(vacancy, facts, await this.identities.level(db, userId)), open: vacancy.isOpen } : null,
      resume: sent && { version: sent.version, content: sent.content, facts: sent.facts && certificatesIn(locale, sent.facts) },
      stages: kinds.map((s) => ({
        position: s.position, kind: s.kind, state: s.state, score: s.score, startedAt: s.startedAt, completedAt: s.completedAt,
        part: partOf(s.kind), isTask: isTaskStage(s.kind), person: this.personFor(s.kind, vacancy.company, locale),
        ...(s.state === "COMPLETED" ? summaryOf(s.evidence as unknown as Evidence, locale) : {}),
      })),
      current: running && !hasEnded(state) ? currentView(running.kind, evidenceOf(running)!, locale) : null,
      canStart: stages.some((s) => s.state === "WAITING") && !running && !hasEnded(state),
      canWithdraw: canMove(state, "WITHDRAWN"),
      outcome: outcome && {
        result: outcome.result, total: outcome.total, parts: outcome.parts, weak: outcome.weak,
        weakSkills: outcome.weakSkills.map((code) => ({ code, tracks: tracksFor(code) })),
        internship: offered && { code: offered.code, title: inLocale(offered.content as unknown as { title: Text }, locale).title },
      },
      canApplyAt: ENDED.includes(state) ? this.waitUntil(application, facts) : null,
    };
  }
}

/** Steps of the tutorial that these records prove. */
export async function provenSteps(db: Tx, resumes: ResumeService, userId: string): Promise<Set<string>> {
  const { row, missing } = await resumes.read(db, userId);
  const sent = await db.jobApplication.count({ where: { userId, submittedAt: { not: null } } });
  const stages = await db.applicationStage.groupBy({ by: ["kind"], where: { state: "COMPLETED", application: { userId } } });
  const finished = new Set(stages.map((s) => s.kind));
  return new Set([
    ...(row && missing.length === 0 ? ["write-cv"] : []),
    ...(sent > 0 ? ["submit-application"] : []),
    ...(finished.has("ASSESSMENT") ? ["finish-assessment"] : []),
    ...(finished.has("TECHNICAL_INTERVIEW") ? ["finish-interview"] : []),
  ]);
}

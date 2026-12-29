import { HttpStatus, Injectable } from "@nestjs/common";
import { ONBOARDING_STEPS } from "../../config/employment.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { Prisma, type ContractEnd } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { inLocale } from "../companies/text.js";
import { NotificationsService, type NotificationType } from "../notifications/notifications.service.js";
import { PayrollService } from "../payroll/payroll.service.js";
import { proofOf } from "../recruitment/domain/evidence.js";
import { tracksFor } from "../recruitment/domain/feedback.js";
import { isAnswerTo, pointsFor, type Answer } from "../recruitment/domain/scoring.js";
import { ResumeService } from "../recruitment/resume.service.js";
import { projectOf } from "../work/content/index.js";
import { endWork } from "../work/domain/end-work.js";
import { MENTOR_TOPICS } from "./content/common.js";
import { dayOf, questionsOf } from "./content/index.js";
import { TEAM_LINES, type Moment, type Relation } from "./content/team.js";
import { canMove, RUNNING } from "./domain/contract.js";
import { currentStep } from "./domain/onboarding.js";
import { bandOf, titleOf } from "./domain/standing.js";
import { publicQuestions, stepView } from "./domain/steps.js";
import { personOf, termsView, type Terms } from "./domain/terms.js";
import type { OnboardingStepDto } from "./dto/employment.dto.js";

type Tx = Prisma.TransactionClient;

const CONTRACT = {
  company: { include: { people: { orderBy: { sortOrder: "asc" } } } },
  offer: { include: { application: { select: { outcome: true } }, vacancy: { select: { skills: { orderBy: { sortOrder: "asc" }, select: { level: true, skill: { select: { code: true } } } } } } } },
  onboarding: { select: { step: true, completedAt: true } },
} satisfies Prisma.EmploymentContractInclude;
type Contract = Prisma.EmploymentContractGetPayload<{ include: typeof CONTRACT }>;

const conflict = (code: ConstructorParameters<typeof ApiError>[1], message: string, details?: unknown) => new ApiError(HttpStatus.CONFLICT, code, message, details);
const termsOf = ({ offer }: Contract) => offer.terms as unknown as Terms;
const doneBy = ({ onboarding }: Contract) => new Set(onboarding.map((o) => o.step));
/** Skills the mentor points to at once. */
const SUGGESTIONS = 3;

/** The player's job: its terms, the first working day, the mentor, and leaving it. */
@Injectable()
export class EmploymentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
    private readonly resumes: ResumeService,
    private readonly notifications: NotificationsService,
    private readonly payroll: PayrollService,
    private readonly audit: AuditService,
  ) {}

  view(userId: string, locale: Locale) {
    return this.read(this.prisma, userId, locale);
  }

  /** Counts a step whose turn it is. Steps that ask something count only when every answer is right; trying again costs nothing. */
  async completeStep(userId: string, { step, answers = [] }: OnboardingStepDto, ip: string | null, locale: Locale) {
    return this.prisma.$transaction(async (tx) => {
      const contract = await this.held(tx, userId);
      const done = doneBy(contract);
      if (!done.has(step)) {
        if (currentStep(done) !== step) throw conflict("ONBOARDING_ORDER", "Finish the earlier steps first");
        const wrong = this.wrongAnswers(contract, step, answers);
        if (wrong.length > 0) return { ...(await this.read(tx, userId, locale)), wrong };
        await tx.onboardingProgress.create({ data: { contractId: contract.id, step } });
        if (currentStep(done.add(step)) === null) await this.finishFirstDay(tx, contract, ip);
      }
      return this.read(tx, userId, locale);
    });
  }

  /** Nothing is taken away: accepted tickets of the open sprint are paid, and the first day that was finished stay on record. */
  async resign(userId: string, ip: string | null, locale: Locale) {
    return this.prisma.$transaction(async (tx) => {
      const contract = await this.leave(tx, userId, "RESIGNED", ip);
      await this.identities.setStatus(tx, userId, "UNEMPLOYED");
      await this.notify(tx, contract, "EMPLOYMENT_ENDED");
      return this.read(tx, userId, locale);
    });
  }

  /** Ends the running contract, in the caller's transaction. The open sprint is paid for what was accepted in it. */
  async leave(tx: Tx, userId: string, reason: ContractEnd, ip: string | null): Promise<Contract> {
    const contract = await this.held(tx, userId);
    if (!canMove(contract.state, "ENDED")) throw new Error(`Contract ${contract.id} cannot end from ${contract.state}`);
    await tx.employmentContract.update({ where: { id: contract.id }, data: { state: "ENDED", endedAt: new Date(), endReason: reason } });
    const sprint = await endWork(tx, contract.id);
    if (sprint) await this.payroll.issue(tx, sprint, ip);
    await this.audit.record({ actorUserId: userId, action: "EMPLOYMENT_ENDED", entityType: "EmploymentContract", entityId: contract.id, metadata: { reason, company: contract.companyCode }, ipAddress: ip }, tx);
    return contract;
  }

  // ─── Helpers ───

  private async finishFirstDay(tx: Tx, contract: Contract, ip: string | null) {
    await tx.employmentContract.update({ where: { id: contract.id }, data: { onboardedAt: new Date() } });
    await this.notify(tx, contract, "ONBOARDING_COMPLETED");
    await this.audit.record({ actorUserId: contract.userId, action: "ONBOARDING_COMPLETED", entityType: "EmploymentContract", entityId: contract.id, ipAddress: ip }, tx);
  }

  private wrongAnswers({ companyCode }: Contract, step: OnboardingStepDto["step"], answers: readonly { code: string; value: Answer }[]): string[] {
    const questions = questionsOf(step, dayOf(companyCode));
    const given = new Map(answers.map((a) => [a.code, a.value]));
    if (answers.length !== questions.length || !questions.every((q) => isAnswerTo(q, given.get(q.code)))) throw new ApiError(HttpStatus.BAD_REQUEST, "ANSWERS_INCOMPLETE", "Answer every question");
    return questions.filter((q) => pointsFor(q, given.get(q.code)!) < 1).map((q) => q.code);
  }

  /** The running contract; requests of the same player wait for each other. */
  private async held(tx: Tx, userId: string): Promise<Contract> {
    await this.identities.lock(tx, userId);
    const contract = await this.running(tx, userId);
    if (!contract) throw conflict("NOT_EMPLOYED", "You have no job at the moment");
    return contract;
  }

  private running(db: Tx, userId: string) {
    return db.employmentContract.findFirst({ where: { userId, state: { in: RUNNING } }, include: CONTRACT });
  }

  private async notify(tx: Tx, contract: Contract, type: NotificationType) {
    await this.notifications.send(tx, { userId: contract.userId, type, params: { contract: contract.id, company: contract.company.name, vacancy: { ...titleOf(termsOf(contract), contract) } }, dedupeKey: `contract:${contract.id}:${type}` });
  }

  private async read(db: Tx, userId: string, locale: Locale) {
    const contract = await this.running(db, userId);
    const past = await db.employmentContract.findMany({ where: { userId, state: "ENDED" }, orderBy: { startedAt: "desc" }, take: 50, include: { company: { select: { code: true, name: true } }, offer: { select: { terms: true } } } });
    return {
      fictional: true,
      job: contract && (await this.job(db, contract, locale)),
      past: past.map((c) => ({ id: c.id, company: c.company, title: inLocale(titleOf(c.offer.terms as unknown as Terms, c), locale), kind: c.kind, startedAt: c.startedAt, endedAt: c.endedAt, endReason: c.endReason, onboarded: c.onboardedAt !== null })),
    };
  }

  private async job(db: Tx, contract: Contract, locale: Locale) {
    const { id, company, pay, ticketBonus, state, startedAt, onboardedAt, companyCode } = contract;
    const terms = termsOf(contract);
    const done = doneBy(contract);
    const now = currentStep(done);
    return {
      id, state, startedAt, onboardedAt,
      company: { code: company.code, name: company.name, buildingId: company.buildingId },
      ...termsView(terms, company.people, locale),
      // After a promotion the contract says more than the offer did.
      title: inLocale(titleOf(terms, contract), locale), kind: contract.kind, level: contract.level,
      band: contract.kind === terms.kind && contract.level === terms.level ? { min: terms.payMin, max: terms.payMax } : bandOf(contract),
      pay, ticketBonus,
      team: done.has("meet-team") ? await this.team(db, contract, terms, locale) : [],
      firstDay: {
        now,
        steps: ONBOARDING_STEPS.map((code) => ({ code, state: done.has(code) ? "DONE" : code === now ? "NOW" : "LATER", ...(done.has(code) || code === now ? stepView(code, company, terms, locale) : { talk: [], sections: [], task: null }) })),
        questions: now ? publicQuestions(now, companyCode, locale) : [],
      },
      // Whom one has not met yet, one cannot ask.
      mentor: done.has("meet-mentor") ? await this.mentor(db, contract, terms, locale) : null,
    };
  }

  /** What the people of one's own team say at work. */
  private async team(db: Tx, { id, company, companyCode }: Contract, terms: Terms, locale: Locale) {
    const sprint = await db.sprint.findFirst({ where: { contractId: id }, orderBy: { number: "desc" }, select: { state: true, talk: { select: { id: true } } } });
    const moment: Moment = sprint?.state === "OPEN" ? "working" : sprint && !sprint.talk ? "talk" : "planning";
    const { reviewer, qa } = projectOf(companyCode);
    const relations: [string, Relation][] = [[terms.lead, "lead"], [terms.mentor, "mentor"], [reviewer, "reviewer"], [qa, "qa"], ...terms.colleagues.map((c): [string, Relation] => [c, "colleague"])];
    // Somebody who is two things at once speaks as the first of them.
    return relations.filter(([code], i) => relations.findIndex(([other]) => other === code) === i).map(([code, relation]) => ({ ...personOf(company.people, code, locale), relation, says: inLocale(TEAM_LINES[relation][moment], locale) }));
  }

  /** The mentor answers questions about working, and points to what the records still lack. Tasks one solves oneself. */
  private async mentor(db: Tx, { userId, company, offer }: Contract, terms: Terms, locale: Locale) {
    const facts = await this.resumes.facts(db, userId);
    const weak = (offer.application.outcome as { weakSkills?: string[] } | null)?.weakSkills ?? [];
    const unproven = offer.vacancy.skills.filter((s) => proofOf(s.skill.code, s.level, facts) !== "VERIFIED").map((s) => s.skill.code);
    const verified = new Set(facts.skills.map((s) => s.code));
    return {
      ...personOf(company.people, terms.mentor, locale),
      topics: MENTOR_TOPICS.map(({ code, question, answer }) => ({ code, question: inLocale(question, locale), reply: inLocale(answer, locale) })),
      progress: { verified: verified.size, asked: offer.vacancy.skills.length, proven: offer.vacancy.skills.length - unproven.length },
      learn: [...new Set([...weak.filter((code) => !verified.has(code)), ...unproven])].slice(0, SUGGESTIONS).map((code) => ({ code, tracks: tracksFor(code) })),
    };
  }
}

/** Steps of the tutorial that these records prove. */
export async function employmentSteps(db: Tx, userId: string): Promise<Set<string>> {
  const answered = await db.jobOffer.count({ where: { state: { in: ["ACCEPTED", "DECLINED"] }, application: { userId } } });
  const onboarded = await db.employmentContract.count({ where: { userId, onboardedAt: { not: null } } });
  return new Set([...(answered > 0 ? ["answer-offer"] : []), ...(onboarded > 0 ? ["finish-onboarding"] : [])]);
}

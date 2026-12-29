import { HttpStatus, Injectable } from "@nestjs/common";
import { CLOSED_LEVELS, type JobLevel, type RetroChange, type RetroWell } from "../../config/progression.js";
import type { NoteRule } from "../../config/work.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { Prisma, type EmploymentEvent } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { inLocale, type Text } from "../companies/text.js";
import { NotificationsService, type NotificationType } from "../notifications/notifications.service.js";
import { findTicket, projectOf, ticketsFor } from "../work/content/index.js";
import { NOTES } from "../work/content/notes.js";
import type { Remark } from "../work/domain/review.js";
import { positionTitle } from "./content/positions.js";
import { ADVICE, CHANGE, DEMO, STRENGTHS, WELL } from "./content/reviews.js";
import type { RetroDto } from "./dto/employment.dto.js";
import { RUNNING } from "./domain/contract.js";
import { feedbackOf, type Feedback, type TicketRecord } from "./domain/feedback.js";
import { evaluate, type Accepted, type Criterion, type Evaluation } from "./domain/review.js";
import { titleOf, type Standing } from "./domain/standing.js";
import { personOf, type Terms } from "./domain/terms.js";

type Tx = Prisma.TransactionClient;

const CONTRACT = {
  company: { include: { people: { orderBy: { sortOrder: "asc" } } } },
  offer: { select: { terms: true } },
} satisfies Prisma.EmploymentContractInclude;
type Contract = Prisma.EmploymentContractGetPayload<{ include: typeof CONTRACT }>;

const TICKET = { sprint: { select: { contractId: true } }, submissions: { select: { reviews: { select: { kind: true, passed: true, remarks: true } } } } } satisfies Prisma.TicketAssignmentInclude;
type TicketRow = Prisma.TicketAssignmentGetPayload<{ include: typeof TICKET }>;

/** What stands in `employment_events`. */
type StoredStanding = Standing & { /** Of a move: the name of the company. */ company?: string };
interface ReviewEvidence { ruleVersion: number; step: Evaluation["step"]; raise: Evaluation["raise"]; feedback: Feedback }
interface RetroEvidence { well: RetroWell; change: RetroChange; /** The records of the sprint point the same way. */ seen: boolean }

const conflict = (code: ConstructorParameters<typeof ApiError>[1], message: string) => new ApiError(HttpStatus.CONFLICT, code, message);
const json = (value: unknown) => value as Prisma.InputJsonValue;
const termsOf = ({ offer }: Contract) => offer.terms as unknown as Terms;
const standingOf = ({ kind, level, pay, ticketBonus }: Contract): Standing => ({ kind, level, pay, ticketBonus });
const REVIEWS = ["REVIEWED", "TAKEN_ON", "PROMOTED", "RAISED"] as const;
const MESSAGE: Record<(typeof REVIEWS)[number], NotificationType> = { REVIEWED: "REVIEW_DONE", TAKEN_ON: "TAKEN_ON", PROMOTED: "PROMOTED", RAISED: "PAY_RAISED" };
const AUDIT = { REVIEWED: "EMPLOYMENT_REVIEWED", TAKEN_ON: "EMPLOYMENT_PROMOTED", PROMOTED: "EMPLOYMENT_PROMOTED", RAISED: "EMPLOYMENT_RAISED" } as const;
/** Tickets the lead looks through for a review. */
const LOOKED_AT = 6;
const HISTORY = 50;

const levelOf = (ticket: string): JobLevel => findTicket(ticket)?.level ?? "JUNIOR";
const accepted = (row: TicketRow): Accepted => ({ level: levelOf(row.ticketCode), submissions: row.submissions.length });
function recordOf({ submissions, hints }: TicketRow): TicketRecord {
  const reviews = submissions.flatMap((s) => s.reviews);
  return {
    submissions: submissions.length,
    hints,
    qaFailed: reviews.filter((r) => r.kind === "QA" && !r.passed).length,
    notes: reviews.flatMap((r) => (r.remarks as unknown as Remark[]).flatMap((m): NoteRule[] => (m.kind === "note" ? [m.rule] : []))),
  };
}

/**
 * Reviews and the talks after sprints. A review reads the records of the player's work and decides by fixed rules
 * (domain/review.ts); the player asks for it, and can lose nothing by it. What was decided, and from what, is kept for good.
 */
@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  view(userId: string, locale: Locale) {
    return this.read(this.prisma, userId, locale);
  }

  async ask(userId: string, ip: string | null, locale: Locale) {
    return this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      const contract = await this.running(tx, userId);
      if (!contract) throw conflict("NOT_EMPLOYED", "You have no job at the moment");
      const { evaluation, rows, news } = await this.stand(tx, contract);
      if (!evaluation.change && !news) throw conflict("REVIEW_TOO_EARLY", "Finish another sprint first: nothing has changed since your last review");
      const { ruleVersion, step, raise, change } = evaluation;
      const type = change?.type ?? "REVIEWED";
      const before = standingOf(contract);
      const evidence: ReviewEvidence = { ruleVersion, step, raise, feedback: feedbackOf(rows.slice(0, LOOKED_AT).map(recordOf)) };
      const { id } = await tx.employmentEvent.create({ data: { userId, contractId: contract.id, type, evidence: json(evidence), ...(change ? { before: json(before), after: json(change.after) } : {}) } });
      if (change) {
        await tx.employmentContract.update({ where: { id: contract.id }, data: change.after });
        await this.identities.setLevel(tx, userId, change.after.level);
      }
      const now = change?.after ?? before;
      await this.notifications.send(tx, { userId, type: MESSAGE[type], params: { company: contract.company.name, vacancy: { ...titleOf(termsOf(contract), now) }, amount: now.pay }, dedupeKey: `employment-event:${id}` });
      await this.audit.record({ actorUserId: userId, action: AUDIT[type], entityType: "EmploymentContract", entityId: contract.id, metadata: { type, ruleVersion, before: { ...before }, after: { ...now } }, ipAddress: ip }, tx);
      return this.read(tx, userId, locale);
    });
  }

  talk(userId: string, locale: Locale) {
    return this.readTalk(this.prisma, userId, locale);
  }

  /** Once per sprint: the first answer stands, and nothing depends on it. */
  async answerTalk(userId: string, { well, change }: RetroDto, locale: Locale) {
    return this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      const contract = await this.running(tx, userId);
      const sprint = contract && (await this.lastClosed(tx, contract.id));
      if (!contract || !sprint) throw conflict("NO_SPRINT_TO_TALK", "Close a sprint first, then there is something to talk about");
      if (!sprint.talk) {
        const evidence: RetroEvidence = { well, change, seen: points(sprint.assignments.map(recordOf)).includes(change) };
        await tx.employmentEvent.create({ data: { userId, contractId: contract.id, type: "RETROSPECTIVE", sprintId: sprint.id, evidence: json(evidence) } });
      }
      return this.readTalk(tx, userId, locale);
    });
  }

  // ─── Reading ───

  private running(db: Tx, userId: string) {
    return db.employmentContract.findFirst({ where: { userId, state: { in: RUNNING } }, include: CONTRACT });
  }

  private lastClosed(db: Tx, contractId: string) {
    return db.sprint.findFirst({ where: { contractId, state: "CLOSED" }, orderBy: { number: "desc" }, include: { talk: true, assignments: { orderBy: { createdAt: "asc" }, include: TICKET } } });
  }

  /** What the records say about somebody in this job now. Queries go one by one: a transaction has one connection. */
  private async stand(db: Tx, contract: Contract) {
    const { userId, id, state } = contract;
    const rows = await db.ticketAssignment.findMany({ where: { userId, state: "COMPLETED" }, orderBy: { completedAt: "desc" }, include: TICKET });
    const events = await db.employmentEvent.findMany({ where: { contractId: id, type: { in: [...REVIEWS] } }, orderBy: { createdAt: "desc" } });
    const agreed = events.find((e) => e.type !== "REVIEWED")?.createdAt ?? contract.startedAt;
    const levels = await db.developerSkill.findMany({ where: { userId }, select: { skillId: true, level: true } });
    const tests = await db.assessmentAttempt.findMany({ where: { userId, passed: true }, select: { assessment: { select: { skillId: true, level: true, purpose: true, targetRank: { select: { code: true } } } } } });
    // Above Beginner a mentor also confirms a level. The passed test is proof enough here, so that nobody waits for a person.
    const passed = tests.flatMap(({ assessment: a }) => (a.purpose === "SKILL_LEVEL" && a.skillId !== null && a.level !== null ? [{ skillId: a.skillId, level: a.level }] : []));
    const count = (levelsAsked: readonly string[]) => new Set([...levels, ...passed].filter((s) => levelsAsked.includes(s.level)).map((s) => s.skillId)).size;
    const evaluation = evaluate({
      standing: standingOf(contract), state,
      accepted: rows.map(accepted),
      sinceAgreed: rows.filter((r) => r.sprint.contractId === id && r.completedAt! > agreed).map(accepted),
      skills: { BEGINNER: count(["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"]), INTERMEDIATE: count(["INTERMEDIATE", "ADVANCED", "EXPERT"]) },
      juniorTest: tests.some(({ assessment: a }) => a.purpose === "RANK_TECHNICAL" && a.targetRank?.code === "JUNIOR"),
    });
    const closed = await db.sprint.count({ where: { contractId: id, state: "CLOSED", ...(events[0] ? { closedAt: { gt: events[0].createdAt } } : {}) } });
    return { evaluation, rows, news: closed > 0 };
  }

  private async read(db: Tx, userId: string, locale: Locale) {
    const contract = await this.running(db, userId);
    const events = await db.employmentEvent.findMany({ where: { userId, type: { not: "RETROSPECTIVE" } }, orderBy: { createdAt: "desc" }, take: HISTORY, include: { contract: { include: CONTRACT } } });
    const profile = await db.developerProfile.findUnique({ where: { userId }, select: { rep: true } });
    const grants = await db.repLedgerEntry.findMany({ where: { userId }, orderBy: { id: "desc" }, take: HISTORY });
    const projects = await db.project.findMany({ where: { id: { in: grants.filter((g) => g.source === "PROJECT").map((g) => g.sourceId) } }, select: { id: true, title: true } });
    return {
      fictional: true,
      level: await this.identities.level(db, userId),
      closedLevels: CLOSED_LEVELS,
      job: contract && (await this.job(db, contract, locale)),
      history: events.map((e) => this.eventView(e, e.contract, locale)),
      rep: {
        total: profile?.rep ?? 0,
        latest: grants.map(({ source, sourceId, amount, createdAt }) => ({
          source, amount, at: createdAt,
          title: source === "PROJECT" ? (projects.find((p) => p.id === sourceId)?.title ?? "") : inLocale(findTicket(sourceId)?.title ?? { en: sourceId, uz: sourceId, ru: sourceId }, locale),
        })),
      },
    };
  }

  private async job(db: Tx, contract: Contract, locale: Locale) {
    const { evaluation, rows, news } = await this.stand(db, contract);
    const { step, raise, change } = evaluation;
    const terms = termsOf(contract);
    const { company, companyCode, kind, level, pay } = contract;
    const done = new Set(rows.map((r) => r.ticketCode));
    return {
      company: { code: company.code, name: company.name },
      title: inLocale(titleOf(terms, contract), locale), kind, level, pay,
      reviewer: personOf(company.people, terms.lead, locale),
      step: step && { type: step.type, level: step.level, title: inLocale(positionTitle(terms.role, step.level), locale), criteria: step.criteria, met: step.met },
      raise,
      /** What a review would bring now. */
      outcome: change && { type: change.type, pay: change.after.pay, ticketBonus: change.after.ticketBonus },
      canAsk: change !== null || news,
      /** Tickets left for this position here. Without any, the way on leads to another company. */
      left: ticketsFor(companyCode, terms.role, level).filter((t) => !done.has(t.code)).length,
    };
  }

  private eventView({ id, type, createdAt, before, after, evidence }: EmploymentEvent, contract: Contract, locale: Locale) {
    const terms = termsOf(contract);
    const { step, raise, feedback } = evidence as unknown as Partial<ReviewEvidence>;
    const view = (value: unknown) => {
      const { company, ...standing } = value as StoredStanding;
      return { ...standing, company: company ?? null };
    };
    const text = (of: Text) => inLocale(of, locale);
    return {
      id, type, at: createdAt,
      company: contract.company.name,
      title: text(titleOf(terms, (after as unknown as Standing | null) ?? contract)),
      from: before && view(before),
      to: after && view(after),
      criteria: (step?.criteria ?? raise?.criteria ?? []) as Criterion[],
      toLevel: step?.level ?? null,
      feedback: feedback ? {
        from: personOf(contract.company.people, terms.lead, locale),
        strengths: feedback.strengths.map((code) => text(STRENGTHS[code])),
        advice: feedback.advice.map((code) => text(typeof code === "string" ? ADVICE[code] : NOTES[code.note])),
      } : null,
    };
  }

  private async readTalk(db: Tx, userId: string, locale: Locale) {
    const contract = await this.running(db, userId);
    const sprint = contract && (await this.lastClosed(db, contract.id));
    if (!contract || !sprint) return { fictional: true, talk: null };
    const before = await db.employmentEvent.findFirst({ where: { contractId: contract.id, type: "RETROSPECTIVE", NOT: { sprintId: sprint.id } }, orderBy: { createdAt: "desc" } });
    const person = (code: string) => personOf(contract.company.people, code, locale);
    const text = (of: Text) => inLocale(of, locale);
    const terms = termsOf(contract);
    const finished = sprint.assignments.filter((a) => a.state === "COMPLETED");
    const planned = (sprint.planned as string[]).length;
    const records = finished.map((a) => ({ code: a.ticketCode, title: text(findTicket(a.ticketCode)?.title ?? { en: a.ticketCode, uz: a.ticketCode, ru: a.ticketCode }), ...recordOf(a) }));
    const answered = sprint.talk && (sprint.talk.evidence as unknown as RetroEvidence);
    return {
      fictional: true,
      talk: {
        sprint: sprint.number, closedAt: sprint.closedAt, planned, company: contract.company.name,
        finished: records.map(({ code, title, submissions, hints, qaFailed }) => ({ code, title, submissions, hints, qaFailed })),
        lines: [
          { person: person(terms.lead), text: text(finished.length === 0 ? DEMO.lead.none : finished.length === planned ? DEMO.lead.all : DEMO.lead.some) },
          ...(finished.length > 0 ? [{ person: person(projectOf(contract.companyCode).qa), text: text(records.some((r) => r.qaFailed > 0) ? DEMO.qa.found : DEMO.qa.clean) }] : []),
        ],
        /** What was to change after the talk before this one. */
        lastTime: before ? text(CHANGE[(before.evidence as unknown as RetroEvidence).change].text) : null,
        well: Object.entries(WELL).map(([code, t]) => ({ code, text: text(t) })),
        change: Object.entries(CHANGE).map(([code, c]) => ({ code, text: text(c.text) })),
        given: answered && { well: answered.well, change: answered.change, seen: answered.seen, reply: { person: person(terms.mentor), text: text(CHANGE[answered.change].reply) } },
      },
    };
  }
}

/** What the records of a sprint would have somebody change. */
function points(tickets: readonly TicketRecord[]): RetroChange[] {
  return [
    ...(tickets.some((t) => t.submissions - t.qaFailed > 1) ? (["criteria-first"] as const) : []),
    ...(tickets.some((t) => t.qaFailed > 0) ? (["odd-cases"] as const) : []),
    ...(tickets.some((t) => t.notes.some((n) => n === "PR_TITLE" || n === "PR_DESCRIPTION")) ? (["describe-change"] as const) : []),
    ...(tickets.some((t) => t.submissions > 2 && t.hints === 0) ? (["ask-sooner"] as const) : []),
  ];
}

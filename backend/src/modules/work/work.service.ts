import { HttpStatus, Injectable } from "@nestjs/common";
import { SPRINT_TICKETS } from "../../config/employment.js";
import { REP, TICKET_XP } from "../../config/progression.js";
import { HINTS, SUBMISSIONS_SHOWN } from "../../config/work.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { Prisma, type TicketAssignment } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { inLocale } from "../companies/text.js";
import { canMove as contractCanMove } from "../employment/domain/contract.js";
import { isClean } from "../employment/domain/review.js";
import { titleOf } from "../employment/domain/standing.js";
import { personOf, type Terms } from "../employment/domain/terms.js";
import { NotificationsService, type NotificationType } from "../notifications/notifications.service.js";
import { PayrollService } from "../payroll/payroll.service.js";
import { CodeGrader } from "../practice/grading/code-grader.js";
import { RepLedgerService } from "../xp/rep-ledger.service.js";
import { XpLedgerService } from "../xp/xp-ledger.service.js";
import { findTicket, gradedCode, gradedFile, projectOf, publicCriteria, publicFile, publicTicket, ticketsFor } from "./content/index.js";
import type { Ticket } from "./content/types.js";
import { isPlan, sprintSize, suggested, waitsFor } from "./domain/plan.js";
import { remarksView, review, type Judged, type Remark } from "./domain/review.js";
import { canMove, canSubmit, stateAfter, UNFINISHED_STATES } from "./domain/ticket.js";
import type { PullRequestDto } from "./dto/work.dto.js";

type Tx = Prisma.TransactionClient;

const CONTRACT = {
  company: { include: { people: { orderBy: { sortOrder: "asc" } } } },
  offer: { select: { terms: true } },
  sprints: { orderBy: { number: "desc" }, include: { assignments: { select: { ticketCode: true, state: true } }, payslip: { select: { amount: true, payableAt: true, paidAt: true } } } },
} satisfies Prisma.EmploymentContractInclude;
type Contract = Prisma.EmploymentContractGetPayload<{ include: typeof CONTRACT }>;
type Sprint = Contract["sprints"][number];

const conflict = (code: ConstructorParameters<typeof ApiError>[1], message: string) => new ApiError(HttpStatus.CONFLICT, code, message);
const notNow = () => conflict("TICKET_STATE", "This is not possible in the present state of the ticket");
const unknown = () => new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Ticket not found");
const termsOf = ({ offer }: Contract) => offer.terms as unknown as Terms;
const poolOf = (contract: Contract) => ticketsFor(contract.companyCode, termsOf(contract).role, contract.level);
const openSprint = ({ sprints }: Contract): Sprint | undefined => sprints.find((s) => s.state === "OPEN");
const doneIn = (rows: readonly Pick<TicketAssignment, "ticketCode" | "state">[]) => new Set(rows.filter((r) => r.state === "COMPLETED").map((r) => r.ticketCode));
const json = (value: unknown) => value as Prisma.InputJsonValue;

/** Sprints, tickets and simulated pull requests of the player's present job. */
@Injectable()
export class WorkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
    private readonly grader: CodeGrader,
    private readonly notifications: NotificationsService,
    private readonly payroll: PayrollService,
    private readonly xp: XpLedgerService,
    private readonly rep: RepLedgerService,
    private readonly audit: AuditService,
  ) {}

  board(userId: string, locale: Locale) {
    return this.readBoard(this.prisma, userId, locale);
  }

  ticket(userId: string, code: string, locale: Locale) {
    return this.readTicket(this.prisma, userId, code, locale);
  }

  async plan(userId: string, codes: string[], ip: string | null, locale: Locale) {
    return this.prisma.$transaction(async (tx) => {
      const contract = await this.held(tx, userId);
      if (openSprint(contract)) throw conflict("SPRINT_OPEN", "Your present sprint is still open");
      const done = doneIn(await this.assignments(tx, userId));
      if (!isPlan(codes, poolOf(contract), done, SPRINT_TICKETS)) {
        throw new ApiError(HttpStatus.BAD_REQUEST, "PLAN_INVALID", "This plan does not fit: choose the tickets of your position that are not done, with everything they wait for");
      }
      const sprint = await tx.sprint.create({ data: { contractId: contract.id, number: (contract.sprints[0]?.number ?? 0) + 1, planned: codes } });
      for (const ticketCode of codes) {
        await tx.ticketAssignment.upsert({ where: { userId_ticketCode: { userId, ticketCode } }, create: { userId, ticketCode, sprintId: sprint.id }, update: { sprintId: sprint.id, state: "ASSIGNED" } });
      }
      await this.audit.record({ actorUserId: userId, action: "SPRINT_PLANNED", entityType: "Sprint", entityId: sprint.id, metadata: { number: sprint.number, tickets: codes }, ipAddress: ip }, tx);
      return this.readBoard(tx, userId, locale);
    });
  }

  /** Early, by the player. It costs nothing: what is not finished waits in the pool with its code. */
  async close(userId: string, ip: string | null, locale: Locale) {
    return this.prisma.$transaction(async (tx) => {
      const contract = await this.held(tx, userId);
      const sprint = openSprint(contract);
      if (!sprint) throw conflict("NO_SPRINT", "You have no open sprint");
      if (sprint.assignments.some((a) => a.state === "APPROVED")) throw conflict("TICKET_STATE", "Merge the approved pull request first");
      await this.closeSprint(tx, contract, sprint, ip);
      return this.readBoard(tx, userId, locale);
    });
  }

  async start(userId: string, code: string, locale: Locale) {
    return this.change(userId, code, locale, async (tx, { ticket, row, done }) => {
      if (row.state === "IN_PROGRESS") return;
      if (!canMove(row.state, "IN_PROGRESS")) throw notNow();
      if (waitsFor(ticket, done).length > 0) throw conflict("TICKET_WAITS", "This ticket waits for another one");
      await tx.ticketAssignment.update({ where: { id: row.id }, data: { state: "IN_PROGRESS", startedAt: row.startedAt ?? new Date() } });
    });
  }

  async hint(userId: string, code: string, locale: Locale) {
    return this.change(userId, code, locale, async (tx, { row }) => {
      if (!canSubmit(row.state)) throw notNow();
      if (row.hints >= HINTS) throw conflict("NO_HINTS_LEFT", "The mentor has given every hint");
      await tx.ticketAssignment.update({ where: { id: row.id }, data: { hints: { increment: 1 } } });
    });
  }

  /** The code runs before anything is locked or written. If the sandbox could not run it, nothing is recorded: that is not a failed attempt. */
  async submit(userId: string, code: string, { title, description, files }: PullRequestDto, locale: Locale) {
    const { ticket, row } = await this.planned(this.prisma, userId, code);
    if (!canSubmit(row.state)) throw notNow();
    if (files.length !== ticket.files.length) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Request validation failed", [{ field: "files", message: "Send every file of the ticket" }]);
    const begun = performance.now();
    const judged: Judged[] = [];
    for (const [i, file] of ticket.files.entries()) {
      judged.push({ file, code: files[i]!, outcomes: await this.grader.grade(userId, gradedFile(file), { html: "", css: "", js: gradedCode(file, files[i]!) }) });
    }
    const durationMs = Math.round(performance.now() - begun);
    const { code: reviewed, qa } = review(judged, title, description);
    return this.change(userId, code, locale, async (tx, { row: now }) => {
      const state = stateAfter(reviewed.passed, qa?.passed ?? false);
      if (!canMove(now.state, state)) throw notNow();
      const number = (await tx.ticketSubmission.count({ where: { assignmentId: now.id } })) + 1;
      const { id } = await tx.ticketSubmission.create({ data: { assignmentId: now.id, number, title, description, durationMs, files: json(judged.map((j) => ({ file: j.file.file, code: j.code }))) } });
      await tx.ticketReview.create({ data: { submissionId: id, kind: "CODE", passed: reviewed.passed, remarks: json(reviewed.remarks) } });
      if (qa) await tx.ticketReview.create({ data: { submissionId: id, kind: "QA", passed: qa.passed, remarks: json(qa.remarks) } });
      await tx.ticketAssignment.update({ where: { id: now.id }, data: { state } });
    });
  }

  /** Completes the ticket, once, and grants its XP and REP. The last ticket of a sprint closes it. */
  async merge(userId: string, code: string, ip: string | null, locale: Locale) {
    return this.change(userId, code, locale, async (tx, { ticket, row, contract, sprint }) => {
      if (!canMove(row.state, "COMPLETED")) throw notNow();
      await tx.ticketAssignment.update({ where: { id: row.id }, data: { state: "COMPLETED", completedAt: new Date() } });
      const clean = isClean({ submissions: await tx.ticketSubmission.count({ where: { assignmentId: row.id } }) });
      await this.xp.grantOnce(tx, { userId, amount: TICKET_XP[ticket.difficulty], source: "WORK_TICKET", sourceId: code, idempotencyKey: `WORK_TICKET:${code}:${userId}` });
      await this.rep.grantOnce(tx, { userId, amount: clean ? REP.cleanTicket : REP.ticket, source: "WORK_TICKET", sourceId: code });
      await this.audit.record({ actorUserId: userId, action: "TICKET_COMPLETED", entityType: "TicketAssignment", entityId: row.id, metadata: { ticket: code, sprint: sprint.number, hints: row.hints }, ipAddress: ip }, tx);
      if (sprint.assignments.every((a) => a.state === "COMPLETED" || a.ticketCode === code)) await this.closeSprint(tx, contract, sprint, ip);
    });
  }

  // ─── Helpers ───

  private async closeSprint(tx: Tx, contract: Contract, sprint: Sprint, ip: string | null) {
    const { userId } = contract;
    await tx.ticketAssignment.updateMany({ where: { sprintId: sprint.id, state: { in: UNFINISHED_STATES } }, data: { state: "BACKLOG" } });
    await tx.sprint.update({ where: { id: sprint.id }, data: { state: "CLOSED", closedAt: new Date() } });
    const completed = await tx.ticketAssignment.count({ where: { sprintId: sprint.id, state: "COMPLETED" } });
    const planned = (sprint.planned as string[]).length;
    await this.notify(tx, contract, "SPRINT_CLOSED", { number: sprint.number, completed, planned }, `sprint:${sprint.id}:closed`);
    await this.audit.record({ actorUserId: userId, action: "SPRINT_CLOSED", entityType: "Sprint", entityId: sprint.id, metadata: { number: sprint.number, completed, planned }, ipAddress: ip }, tx);
    await this.payroll.issue(tx, sprint.id, ip);
    if (contractCanMove(contract.state, "ACTIVE") && (await this.completedHere(tx, contract)) >= contract.probationSprints * SPRINT_TICKETS) {
      await tx.employmentContract.update({ where: { id: contract.id }, data: { state: "ACTIVE" } });
      await this.notify(tx, contract, "PROBATION_PASSED", {}, `contract:${contract.id}:PROBATION_PASSED`);
      await this.audit.record({ actorUserId: userId, action: "PROBATION_PASSED", entityType: "EmploymentContract", entityId: contract.id, ipAddress: ip }, tx);
    }
  }

  private async notify(tx: Tx, contract: Contract, type: NotificationType, params: Prisma.InputJsonObject, dedupeKey: string) {
    await this.notifications.send(tx, { userId: contract.userId, type, params: { contract: contract.id, company: contract.company.name, vacancy: { ...titleOf(termsOf(contract), contract) }, ...params }, dedupeKey });
  }

  /** Over all contracts at this company: what one has shown there counts when one comes back. */
  private completedHere(db: Tx, { userId, companyCode }: Contract) {
    return db.ticketAssignment.count({ where: { userId, state: "COMPLETED", sprint: { contract: { companyCode } } } });
  }

  private assignments(db: Tx, userId: string) {
    return db.ticketAssignment.findMany({ where: { userId } });
  }

  private running(db: Tx, userId: string) {
    return db.employmentContract.findFirst({ where: { userId, state: { not: "ENDED" } }, include: CONTRACT });
  }

  private async working(db: Tx, userId: string): Promise<Contract> {
    const contract = await this.running(db, userId);
    if (!contract) throw conflict("NOT_EMPLOYED", "You have no job at the moment");
    if (!contract.onboardedAt) throw conflict("FIRST_DAY_NOT_FINISHED", "Finish your first working day first");
    return contract;
  }

  /** The running contract; requests of the same player wait for each other. */
  private async held(tx: Tx, userId: string): Promise<Contract> {
    await this.identities.lock(tx, userId);
    return this.working(tx, userId);
  }

  /** A ticket of the open sprint. */
  private async planned(db: Tx, userId: string, code: string) {
    const contract = await this.working(db, userId);
    const ticket = poolOf(contract).find((t) => t.code === code);
    if (!ticket) throw unknown();
    const sprint = openSprint(contract);
    if (!sprint) throw conflict("NO_SPRINT", "You have no open sprint");
    const rows = await this.assignments(db, userId);
    const row = rows.find((r) => r.ticketCode === code && r.sprintId === sprint.id);
    if (!row) throw notNow();
    return { contract, ticket, sprint, row, done: doneIn(rows) };
  }

  private change(userId: string, code: string, locale: Locale, act: (tx: Tx, held: Awaited<ReturnType<WorkService["planned"]>>) => Promise<void>) {
    return this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      await act(tx, await this.planned(tx, userId, code));
      return this.readTicket(tx, userId, code, locale);
    });
  }

  // ─── Reading ───

  private async readBoard(db: Tx, userId: string, locale: Locale) {
    const contract = await this.running(db, userId);
    if (!contract) return { fictional: true, job: null };
    const { company, state, kind, onboardedAt, probationSprints, sprints } = contract;
    const terms = termsOf(contract);
    const project = projectOf(contract.companyCode);
    const pool = poolOf(contract);
    const rows = await this.assignments(db, userId);
    const done = doneIn(rows);
    const open = openSprint(contract);
    const person = (code: string) => personOf(company.people, code, locale);
    const view = (ticket: Ticket) => {
      const row = rows.find((r) => r.ticketCode === ticket.code);
      return { ...publicTicket(ticket, locale), state: row?.state ?? null, begun: row !== undefined && row.startedAt !== null, waitsFor: waitsFor(ticket, done).map((code) => ({ code, title: inLocale(findTicket(code)!.title, locale) })) };
    };
    return {
      fictional: true,
      job: {
        company: { code: company.code, name: company.name, buildingId: company.buildingId },
        title: inLocale(titleOf(terms, contract), locale), kind, level: contract.level, state, onboarded: onboardedAt !== null,
        project: { name: inLocale(project.name, locale), about: inLocale(project.about, locale) },
        people: { mentor: person(terms.mentor), reviewer: person(project.reviewer), qa: person(project.qa) },
        probation: { completed: await this.completedHere(db, contract), needed: probationSprints * SPRINT_TICKETS },
        sprint: open ? { number: open.number, startedAt: open.startedAt, tickets: (open.planned as string[]).flatMap((code) => findTicket(code) ?? []).map(view) } : null,
        next: { number: (sprints[0]?.number ?? 0) + 1, size: sprintSize(pool, done, SPRINT_TICKETS), suggested: suggested(pool, done, SPRINT_TICKETS) },
        pool: pool.map(view),
        past: sprints.filter((s) => s.state === "CLOSED").map((s) => ({ number: s.number, startedAt: s.startedAt, closedAt: s.closedAt, planned: (s.planned as string[]).length, completed: doneIn(s.assignments).size, payslip: s.payslip })),
      },
    };
  }

  /** A ticket of the player's position, or one they have worked on before. */
  private async readTicket(db: Tx, userId: string, code: string, locale: Locale) {
    const ticket = findTicket(code);
    if (!ticket) throw unknown();
    const row = await db.ticketAssignment.findUnique({ where: { userId_ticketCode: { userId, ticketCode: code } }, include: { sprint: { include: { contract: { include: CONTRACT } } } } });
    const running = await this.running(db, userId);
    const mine = running && poolOf(running).includes(ticket) ? running : null;
    const contract = mine ?? row?.sprint.contract;
    if (!contract) throw unknown();
    const project = projectOf(contract.companyCode);
    const terms = termsOf(contract);
    const done = doneIn(await this.assignments(db, userId));
    const submissions = row ? await db.ticketSubmission.findMany({ where: { assignmentId: row.id }, orderBy: { number: "desc" }, take: SUBMISSIONS_SHOWN, include: { reviews: true } }) : [];
    const person = (who: string) => personOf(contract.company.people, who, locale);
    const answer = (of: (typeof submissions)[number], kind: "CODE" | "QA") => {
      const found = of.reviews.find((r) => r.kind === kind);
      return found ? { passed: found.passed, remarks: remarksView(ticket, kind, found.remarks as unknown as Remark[], locale) } : null;
    };
    const open = row !== null && row.startedAt !== null;
    return {
      fictional: true,
      ...publicTicket(ticket, locale),
      why: inLocale(ticket.why, locale),
      criteria: publicCriteria(ticket, locale),
      company: { code: contract.company.code, name: contract.company.name, buildingId: contract.company.buildingId },
      project: inLocale(project.name, locale),
      people: { mentor: person(terms.mentor), reviewer: person(project.reviewer), qa: person(project.qa) },
      state: row?.state ?? null,
      /** False: it can be read, but not worked on now. */
      inSprint: mine !== null && row !== null && openSprint(mine)?.id === row.sprintId,
      branch: `work/${code.slice(code.indexOf("-") + 1)}`,
      needs: ticket.needs.map((need) => ({ code: need, title: inLocale(findTicket(need)!.title, locale), done: done.has(need) })),
      hints: { given: ticket.hints.slice(0, row?.hints ?? 0).map((h) => inLocale(h, locale)), left: HINTS - (row?.hints ?? 0) },
      files: open ? ticket.files.map((f) => publicFile(f, locale)) : [],
      /** The code handed in last, to go on with. */
      latest: submissions[0] ? (submissions[0].files as unknown as { file: string; code: string }[]) : null,
      submissions: submissions.map((s) => ({ number: s.number, title: s.title, description: s.description, at: s.createdAt, durationMs: s.durationMs, review: answer(s, "CODE")!, qa: answer(s, "QA") })),
      completedAt: row?.completedAt ?? null,
    };
  }
}

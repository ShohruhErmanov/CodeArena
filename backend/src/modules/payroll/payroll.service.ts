import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import type { Locale } from "../../common/i18n/locale.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { PAYROLL } from "../../config/economy.js";
import { SPRINT_TICKETS } from "../../config/employment.js";
import { UPKEEP } from "../../config/homes.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import { inLocale } from "../companies/text.js";
import { WalletService } from "../economy/wallet.service.js";
import { HousingService } from "../housing/housing.service.js";
import { standingAt, titleOf } from "../employment/domain/standing.js";
import type { Terms } from "../employment/domain/terms.js";
import { NotificationsService } from "../notifications/notifications.service.js";
import { findTicket } from "../work/content/index.js";
import { paydayAfter, payslipOf, totalOf, withUpkeep, type PayItem } from "./domain/payslip.js";

type Tx = Prisma.TransactionClient;

const RECORD = { sprint: { include: { contract: { include: { company: { select: { code: true, name: true } }, offer: { select: { terms: true } }, events: { where: { type: { notIn: ["REVIEWED", "RETROSPECTIVE"] } }, orderBy: { createdAt: "desc" }, select: { after: true, createdAt: true } } } } } } } satisfies Prisma.PayrollRecordInclude;
type PayrollRow = Prisma.PayrollRecordGetPayload<{ include: typeof RECORD }>;
/** What the position was called when the sprint closed. */
function titleThen({ sprint }: PayrollRow) {
  const terms = sprint.contract.offer.terms as unknown as Terms;
  return titleOf(terms, standingAt(sprint.contract.events, sprint.closedAt) ?? terms);
}

/** How often waiting payslips whose day has come are looked for, milliseconds. */
const ROUND = 60_000;

/** Salaries: one payslip for each closed sprint with accepted work, paid once, now or when its day has come. */
@Injectable()
export class PayrollService implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(PayrollService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly identities: CareerIdentityService,
    private readonly wallets: WalletService,
    private readonly housing: HousingService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.payday().catch((error: unknown) => this.log.error("Payday failed; the next round tries again", error instanceof Error ? error.stack : String(error))), ROUND);
    this.timer.unref();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  /**
   * Writes the payslip of a sprint that the caller has just closed, in the same transaction, and pays it if its day is today.
   * The caller holds the player's career identity: payslips of one player are written one after another.
   */
  async issue(tx: Tx, sprintId: string, ip: string | null): Promise<void> {
    const { contract, planned, assignments } = await tx.sprint.findUniqueOrThrow({
      where: { id: sprintId },
      include: { contract: true, assignments: { where: { state: "COMPLETED" }, orderBy: { completedAt: "asc" }, select: { ticketCode: true, _count: { select: { submissions: true } } } } },
    });
    const earned = payslipOf(contract, (planned as string[]).length, assignments.map((a) => ({ code: a.ticketCode, submissions: a._count.submissions })));
    if (earned.length === 0) return;
    const { userId } = contract;
    const items = withUpkeep(earned, await this.housing.upkeepHome(tx, userId));
    const last = await tx.payrollRecord.findFirst({ where: { userId }, orderBy: { payableAt: "desc" }, select: { payableAt: true } });
    const now = new Date();
    const record = await tx.payrollRecord.create({
      data: { userId, sprintId, items: items as unknown as Prisma.InputJsonValue, amount: totalOf(items), payableAt: paydayAfter(now, last?.payableAt ?? null) },
      include: RECORD,
    });
    if (record.payableAt <= now) await this.pay(tx, record, ip);
  }

  /** The player's payslips, newest first. Whatever is due by now is paid before they are read. */
  async list(userId: string, ip: string | null, locale: Locale) {
    await this.settle(userId, ip);
    // One for each sprint with accepted work, and every ticket is accepted once: the list stays short.
    const records = await this.prisma.payrollRecord.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], include: RECORD });
    const sum = (rows: readonly PayrollRow[]) => rows.reduce((total, r) => total + r.amount, 0);
    return {
      fictional: true,
      paid: sum(records.filter((r) => r.paidAt)),
      waiting: sum(records.filter((r) => !r.paidAt)),
      rules: { sprintTickets: SPRINT_TICKETS, ...PAYROLL, upkeepMaxPercent: UPKEEP.maxPercent },
      payslips: records.map((r) => ({
        id: r.id,
        company: r.sprint.contract.company,
        title: inLocale(titleThen(r), locale),
        sprint: r.sprint.number,
        closedAt: r.sprint.closedAt,
        amount: r.amount,
        payableAt: r.payableAt,
        paidAt: r.paidAt,
        items: (r.items as unknown as PayItem[]).map((i) => (i.kind === "TICKET" ? { ...i, title: inLocale(findTicket(i.ticket)?.title ?? { en: i.ticket, uz: i.ticket, ru: i.ticket }, locale) } : i)),
      })),
    };
  }

  // ─── Paying ───

  /** Every player with a payslip whose day has come. One player's trouble does not keep the others waiting. */
  private async payday(): Promise<void> {
    const due = await this.prisma.payrollRecord.findMany({ where: { paidAt: null, payableAt: { lte: new Date() } }, distinct: ["userId"], select: { userId: true }, take: 100 });
    for (const { userId } of due) {
      try {
        await this.settle(userId, null);
      } catch (error) {
        this.log.error(`Payslips of ${userId} could not be paid`, error instanceof Error ? error.stack : String(error));
      }
    }
  }

  private async settle(userId: string, ip: string | null): Promise<void> {
    const due = () => ({ userId, paidAt: null, payableAt: { lte: new Date() } });
    if ((await this.prisma.payrollRecord.count({ where: due() })) === 0) return;
    await this.prisma.$transaction(async (tx) => {
      await this.identities.lock(tx, userId);
      // Read again behind the lock: another request may have paid in the meantime.
      for (const record of await tx.payrollRecord.findMany({ where: due(), orderBy: { payableAt: "asc" }, include: RECORD })) await this.pay(tx, record, ip);
    });
  }

  private async pay(tx: Tx, record: PayrollRow, ip: string | null): Promise<void> {
    const { id, userId, amount, sprint } = record;
    const { company, id: contract } = sprint.contract;
    await this.wallets.earn(tx, "SALARY", { userId, amount, source: "PAYROLL", code: String(sprint.number), description: company.name, key: `payroll:${contract}:${sprint.id}` });
    await tx.payrollRecord.update({ where: { id }, data: { paidAt: new Date() } });
    await this.notifications.send(tx, { userId, type: "SALARY_PAID", params: { company: company.name, vacancy: { ...titleThen(record) }, number: sprint.number, amount }, dedupeKey: `payroll:${id}` });
    await this.audit.record({ actorUserId: userId, action: "PAYROLL_PAID", entityType: "PayrollRecord", entityId: id, metadata: { company: company.code, sprint: sprint.number, amount }, ipAddress: ip }, tx);
  }
}

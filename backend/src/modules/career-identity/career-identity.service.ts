import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import type { EmploymentLevel, EmploymentStatus } from "../../generated/prisma/enums.js";
import { HOMES, STARTER_HOME } from "../../config/homes.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { reaches } from "../employment/domain/standing.js";
import { NotificationsService } from "../notifications/notifications.service.js";

type Tx = Prisma.TransactionClient;

/** Who the player is at work and where they live. The CodeArena rank is separate and belongs to the career module. */
@Injectable()
export class CareerIdentityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Gives the account its identity (junior, looking for a job) and the starter home unless it has them: at registration, and
   * for older accounts the first time they are needed. The primary key lets it happen once per account.
   */
  async open(tx: Tx, userId: string): Promise<void> {
    const opened = await tx.careerIdentity.createMany({ data: [{ userId }], skipDuplicates: true });
    if (opened.count === 0) return;
    await tx.homeOwnership.create({ data: { userId, homeCode: STARTER_HOME, pricePaid: 0, isCurrent: true } });
    await this.notifications.send(tx, { userId, type: "WELCOME", params: { home: STARTER_HOME }, dedupeKey: "welcome" });
    await this.audit.record({ actorUserId: userId, action: "CAREER_IDENTITY_OPENED", entityType: "CareerIdentity", entityId: userId }, tx);
  }

  /** Opens the identity if need be and holds it until the transaction ends: what one player does at once waits for each other. */
  async lock(tx: Tx, userId: string): Promise<void> {
    await this.open(tx, userId);
    await tx.$queryRaw`SELECT user_id FROM career_identities WHERE user_id = ${userId}::uuid FOR UPDATE`;
  }

  /** Code of the company the player works at now. */
  async employer(db: Tx, userId: string): Promise<string | null> {
    return (await db.employmentContract.findFirst({ where: { userId, state: { not: "ENDED" } }, select: { companyCode: true } }))?.companyCode ?? null;
  }

  /** The level does not change with a job: only a promotion raises it (`setLevel`). */
  async setStatus(tx: Tx, userId: string, status: EmploymentStatus): Promise<void> {
    await tx.careerIdentity.update({ where: { userId }, data: { status } });
  }

  async level(db: Tx, userId: string): Promise<EmploymentLevel> {
    return (await db.careerIdentity.findUnique({ where: { userId }, select: { level: true } }))?.level ?? "JUNIOR";
  }

  /** After a promotion (employment/reviews.service.ts). A level once reached stays, whatever job comes later. */
  async setLevel(tx: Tx, userId: string, level: EmploymentLevel): Promise<void> {
    if (!reaches(await this.level(tx, userId), level)) await tx.careerIdentity.update({ where: { userId }, data: { level } });
  }

  async view(userId: string) {
    const known = await this.prisma.careerIdentity.findUnique({ where: { userId }, select: { userId: true } });
    if (!known) await this.prisma.$transaction((tx) => this.open(tx, userId));
    const { level, status, createdAt } = await this.prisma.careerIdentity.findUniqueOrThrow({ where: { userId } });
    const homes = await this.prisma.homeOwnership.findMany({ where: { userId }, orderBy: { acquiredAt: "asc" } });
    const current = homes.find((h) => h.isCurrent)!;
    return {
      level,
      status,
      since: createdAt,
      home: { code: current.homeCode, acquiredAt: current.acquiredAt, equipment: HOMES.find((h) => h.code === current.homeCode)?.equipment ?? [] },
    };
  }
}

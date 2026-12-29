import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { NotificationQuery } from "./dto.js";

/** Kinds of message. The client words each of them in the reader's language. */
export type NotificationType =
  | "WELCOME" | "TUTORIAL_REWARD" | "APPLICATION_SENT" | "APPLICATION_SHORTLISTED" | "APPLICATION_OFFER" | "APPLICATION_REJECTED"
  | "OFFER_EXPIRED" | "EMPLOYMENT_STARTED" | "ONBOARDING_COMPLETED" | "EMPLOYMENT_ENDED" | "SPRINT_CLOSED" | "PROBATION_PASSED" | "SALARY_PAID"
  | "REVIEW_DONE" | "TAKEN_ON" | "PROMOTED" | "PAY_RAISED" | "COMPANY_CHANGED";

export interface NewNotification {
  userId: string;
  type: NotificationType;
  params: Prisma.InputJsonObject;
  /** Names the event: a second message about it is not sent. */
  dedupeKey: string;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Part of the caller's transaction, so a message never tells of something that did not happen. */
  async send(tx: Prisma.TransactionClient, notification: NewNotification): Promise<void> {
    await tx.notification.createMany({ data: [notification], skipDuplicates: true });
  }

  async list(userId: string, { page, pageSize }: NotificationQuery) {
    const [items, total, unread] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { id: true, type: true, params: true, readAt: true, createdAt: true },
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, readAt: null } }),
    ]);
    return { items, total, unread };
  }

  async read(userId: string, id: string) {
    const found = await this.prisma.notification.findFirst({ where: { id, userId }, select: { readAt: true } });
    if (!found) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Notification not found");
    await this.prisma.notification.updateMany({ where: { id, userId, readAt: null }, data: { readAt: new Date() } });
    return this.unread(userId);
  }

  async readAll(userId: string) {
    await this.prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
    return this.unread(userId);
  }

  private async unread(userId: string) {
    return { unread: await this.prisma.notification.count({ where: { userId, readAt: null } }) };
  }
}

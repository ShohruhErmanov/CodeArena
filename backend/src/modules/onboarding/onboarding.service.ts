import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { advance, type OnboardingEvent, type Progress } from "./domain/progress.js";
import type { OnboardingEventDto } from "./dto/onboarding.dto.js";

/** `changed`: this very request moved it on. Of two tabs that open at once only one is told so. */
export type OnboardingView = Progress & { changed: boolean };

/** When something happened for the first time. */
const FIRST_TIMES: Partial<Record<OnboardingEvent, "introShownAt" | "detailsViewedAt" | "acceptedAt" | "completedAt">> = {
  INTRO_SHOWN: "introShownAt",
  DETAILS_VIEWED: "detailsViewedAt",
  DESTINATION_ACCEPTED: "acceptedAt",
  ARRIVED: "completedAt",
};

/** The introduction of a new player to the city. It only remembers: no coins, XP or rights depend on it. */
@Injectable()
export class OnboardingService {
  constructor(private readonly prisma: PrismaService) {}

  /** Null: the account is older than the introduction, so not a new player. */
  async get(userId: string): Promise<OnboardingView | null> {
    const row = await this.prisma.playerOnboarding.findUnique({ where: { userId }, select: { status: true, direction: true } });
    return row && { ...row, changed: false };
  }

  async record(userId: string, { event, direction }: OnboardingEventDto): Promise<OnboardingView | null> {
    return this.prisma.$transaction(async (tx) => {
      // Two tabs or devices take turns.
      await tx.$queryRaw`SELECT user_id FROM player_onboarding WHERE user_id = ${userId}::uuid FOR UPDATE`;
      const row = await tx.playerOnboarding.findUnique({ where: { userId } });
      if (!row) return null;
      const now: Progress = { status: row.status, direction: row.direction };
      const next = advance(now, event, direction);
      const changed = next !== now;
      const field = FIRST_TIMES[event];
      const first: Prisma.PlayerOnboardingUpdateInput = field && !row[field] && (changed || event === "DETAILS_VIEWED") ? { [field]: new Date() } : {};
      if (changed || Object.keys(first).length > 0) await tx.playerOnboarding.update({ where: { userId }, data: { ...next, ...first } });
      return { ...next, changed };
    });
  }
}

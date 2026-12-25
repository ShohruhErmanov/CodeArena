import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma, RankCode, RankRequirementKind } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EDUCATION_REWARDS } from "../../config/economy.js";
import { AuditService } from "../audit/audit.service.js";
import { WalletService } from "../economy/wallet.service.js";
import { CareerMetricsService } from "./career-metrics.service.js";
import { evaluatePromotion, type PromotionEvaluation } from "./domain/promotion.js";
import { parseRequirementParams, RequirementParamsError, type RankRequirementConfig } from "./domain/requirements.js";
import type { UpsertRequirementDto } from "./dto/career.dto.js";

type RequirementRow = { kind: RankRequirementKind; params: Prisma.JsonValue; description: string };

function toConfigs(rows: readonly RequirementRow[]): RankRequirementConfig[] {
  return rows.map((row) => ({ kind: row.kind, params: parseRequirementParams(row.kind, row.params), description: row.description }));
}

const RANK_VIEW = { code: true, level: true, title: true, description: true } as const;

@Injectable()
export class CareerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: CareerMetricsService,
    private readonly audit: AuditService,
    private readonly wallets: WalletService,
  ) {}

  async listRanks() {
    const ranks = await this.prisma.developerRank.findMany({
      orderBy: { level: "asc" },
      select: { ...RANK_VIEW, requirements: { orderBy: { sortOrder: "asc" }, select: { kind: true, params: true, description: true } } },
    });
    return ranks.map((rank) => ({ ...rank, requirements: toConfigs(rank.requirements) }));
  }

  /** Current rank, the next rank's requirement checklist (evaluated now) and career history. */
  async getCareer(userId: string) {
    const profile = await this.loadProfile(userId);
    const next = await this.nextRank(profile.rank.level);
    const evaluation = next ? evaluatePromotion(toConfigs(next.requirements), await this.metrics.collect({ userId, xp: profile.xp, rep: profile.rep }, next.id)) : null;
    const history = await this.prisma.careerHistory.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        eventType: true,
        note: true,
        createdAt: true,
        fromRank: { select: { code: true, title: true } },
        toRank: { select: { code: true, title: true } },
      },
    });
    return {
      rank: profile.rank,
      xp: profile.xp,
      rep: profile.rep,
      nextRank: next ? { code: next.code, level: next.level, title: next.title, description: next.description } : null,
      evaluation,
      history,
    };
  }

  /**
   * Promotes the caller one rank if — and only if — every requirement of the next
   * rank is met by server-side data. Runs in a serializable transaction with an
   * optimistic rank check, so concurrent requests cannot promote twice.
   */
  async requestPromotion(userId: string, ip: string | null) {
    const outcome = await this.prisma.$transaction(
      async (tx) => {
        const profile = await tx.developerProfile.findUniqueOrThrow({
          where: { userId },
          select: { id: true, xp: true, rep: true, rankId: true, rank: { select: RANK_VIEW } },
        });
        const next = await tx.developerRank.findUnique({
          where: { level: profile.rank.level + 1 },
          select: { id: true, ...RANK_VIEW, requirements: { orderBy: { sortOrder: "asc" }, select: { kind: true, params: true, description: true } } },
        });
        if (!next) throw new ApiError(HttpStatus.CONFLICT, "ALREADY_TOP_RANK", "You already hold the highest rank");

        // Metrics are read inside the serializable transaction, so they cannot change under the decision.
        const evaluation = evaluatePromotion(toConfigs(next.requirements), await this.metrics.collect({ userId, xp: profile.xp, rep: profile.rep }, next.id, tx));
        if (!evaluation.eligible) return { promoted: false as const, profileId: profile.id, target: next.code, evaluation };

        const changed = await tx.developerProfile.updateMany({ where: { id: profile.id, rankId: profile.rankId }, data: { rankId: next.id } });
        if (changed.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "Your rank changed meanwhile. Reload and try again.");

        await tx.careerHistory.create({
          data: {
            profileId: profile.id,
            eventType: "PROMOTED",
            fromRankId: profile.rankId,
            toRankId: next.id,
            actorUserId: userId,
            note: `Promoted to ${next.title}`,
            evaluation: evaluation as unknown as Prisma.InputJsonValue,
          },
        });
        await this.audit.record(
          { actorUserId: userId, action: "PROMOTION_GRANTED", entityType: "DeveloperProfile", entityId: profile.id, metadata: { from: profile.rank.code, to: next.code }, ipAddress: ip },
          tx,
        );
        await this.wallets.earn(tx, "OTHER_REWARD", { userId, amount: EDUCATION_REWARDS.promotionPerRankLevel * next.level, source: "PROMOTION", code: next.code, description: `Promoted to ${next.title}`, key: `promotion:${next.code}:${userId}` });
        return { promoted: true as const, profileId: profile.id, rank: { code: next.code, level: next.level, title: next.title }, evaluation };
      },
      { isolationLevel: "Serializable" },
    );

    if (!outcome.promoted) {
      await this.audit.record({
        actorUserId: userId,
        action: "PROMOTION_DENIED",
        entityType: "DeveloperProfile",
        entityId: outcome.profileId,
        metadata: { target: outcome.target, unmet: outcome.evaluation.checks.filter((c) => !c.met).map((c) => c.kind) },
        ipAddress: ip,
      });
      throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, "PROMOTION_REQUIREMENTS_NOT_MET", "Not every requirement for the next rank is met yet", {
        target: outcome.target,
        evaluation: outcome.evaluation satisfies PromotionEvaluation,
      });
    }
    return { rank: outcome.rank, evaluation: outcome.evaluation };
  }

  /** Administrators tune requirements; every change is validated and audited with before/after values. */
  async upsertRequirement(actorUserId: string, code: RankCode, kind: RankRequirementKind, dto: UpsertRequirementDto, ip: string | null) {
    let params: ReturnType<typeof parseRequirementParams>;
    try {
      params = parseRequirementParams(kind, dto.params);
    } catch (error) {
      if (error instanceof RequirementParamsError) throw new ApiError(HttpStatus.BAD_REQUEST, "INVALID_REQUIREMENT", error.message);
      throw error;
    }
    return this.prisma.$transaction(async (tx) => {
      const rank = await tx.developerRank.findUnique({ where: { code }, select: { id: true, level: true } });
      if (!rank) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", `Rank ${code} not found`);
      if (rank.level === 1) throw new ApiError(HttpStatus.BAD_REQUEST, "INVALID_REQUIREMENT", "The entry rank has no requirements");
      const before = await tx.rankRequirement.findUnique({ where: { rankId_kind: { rankId: rank.id, kind } } });
      const description = dto.description ?? before?.description;
      if (!description) throw new ApiError(HttpStatus.BAD_REQUEST, "INVALID_REQUIREMENT", "A description is required for a new requirement");
      const saved = await tx.rankRequirement.upsert({
        where: { rankId_kind: { rankId: rank.id, kind } },
        update: { params: params as Prisma.InputJsonValue, description, updatedById: actorUserId },
        create: { rankId: rank.id, kind, params: params as Prisma.InputJsonValue, description, updatedById: actorUserId, sortOrder: 100 },
        select: { kind: true, params: true, description: true, updatedAt: true },
      });
      await this.audit.record(
        {
          actorUserId,
          action: "RANK_REQUIREMENT_UPDATED",
          entityType: "RankRequirement",
          entityId: `${code}:${kind}`,
          metadata: { before: before ? { params: before.params, description: before.description } : null, after: { params: saved.params, description: saved.description } } as Prisma.InputJsonValue,
          ipAddress: ip,
        },
        tx,
      );
      return { rank: code, ...saved };
    });
  }

  private async loadProfile(userId: string) {
    const profile = await this.prisma.developerProfile.findUnique({
      where: { userId },
      select: { id: true, xp: true, rep: true, rank: { select: RANK_VIEW } },
    });
    if (!profile) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Developer profile not found");
    return profile;
  }

  private nextRank(level: number) {
    return this.prisma.developerRank.findUnique({
      where: { level: level + 1 },
      select: { id: true, ...RANK_VIEW, requirements: { orderBy: { sortOrder: "asc" }, select: { kind: true, params: true, description: true } } },
    });
  }
}

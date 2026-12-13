import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { levelRank } from "../skills/domain/levels.js";
import type { CareerMetrics } from "./domain/promotion.js";

type Db = Prisma.TransactionClient | PrismaService;

/**
 * Collects the verified inputs promotion depends on, from server-side data only.
 * - Skills: verified levels in developer_skills (written only by assessment
 *   auto-verification or mentor approval), as 1–4.
 * - Technical assessment: a passed rank technical assessment for the target rank.
 * Projects, review quality, activity and mentor approval of promotions arrive in
 * later slices; until then those inputs are empty and the requirements stay unmet.
 * XP, REP and (later) CA Coins are separate values and never derived from skills.
 */
@Injectable()
export class CareerMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async collect(profile: { userId: string; xp: number; rep: number }, targetRankId: number | null, db: Db = this.prisma): Promise<CareerMetrics> {
    const [skills, passedRankAssessment] = await Promise.all([
      db.developerSkill.findMany({ where: { userId: profile.userId }, select: { level: true } }),
      targetRankId === null
        ? Promise.resolve(0)
        : db.assessmentAttempt.count({
            where: { userId: profile.userId, status: "SCORED", passed: true, assessment: { purpose: "RANK_TECHNICAL", targetRankId } },
          }),
    ]);
    return {
      xp: profile.xp,
      rep: profile.rep,
      verifiedSkillLevels: skills.map((s) => levelRank(s.level)),
      verifiedProjects: 0,
      averageCodeQuality: null,
      passedTechnicalAssessment: passedRankAssessment > 0,
      activeWeeks: 0,
      mentorApproved: false,
    };
  }
}

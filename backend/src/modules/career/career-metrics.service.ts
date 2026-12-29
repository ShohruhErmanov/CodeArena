import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { latestSubmission, verificationState } from "../projects/domain/lifecycle.js";
import { qualityOfRatings, type CriterionResult } from "../projects/domain/review.js";
import { levelRank } from "../skills/domain/levels.js";
import { distinctWeeks } from "./domain/activity.js";
import type { CareerMetrics } from "./domain/promotion.js";

type Db = Prisma.TransactionClient | PrismaService;

/**
 * Collects the verified inputs promotion depends on, from server-side data only.
 * - Skills: verified levels in developer_skills (written only by assessment
 *   auto-verification or mentor approval), as 1–4.
 * - Technical assessment: a passed rank technical assessment for the target rank.
 * - Projects: published ones whose present revision a mentor approved. Their quality is the average of what the mentors'
 *   ratings are worth; a project whose reviewer could judge nothing is left out of it.
 * - Activity: calendar weeks (Monday to Sunday, UTC) with a solved challenge, a submitted assessment, an accepted ticket or a
 *   submitted project. Weeks need not follow each other, so a break costs nothing.
 * A mentor's approval of a promotion has no page yet: that input stays false and the requirement unmet.
 * XP, REP and CA Coins are separate values and never derived from skills.
 */
@Injectable()
export class CareerMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Queries go one by one, because the caller may pass a transaction. */
  async collect({ userId, xp, rep }: { userId: string; xp: number; rep: number }, targetRankId: number | null, db: Db = this.prisma): Promise<CareerMetrics> {
    const skills = await db.developerSkill.findMany({ where: { userId }, select: { level: true } });
    const passedRankAssessment = targetRankId === null ? 0 : await db.assessmentAttempt.count({
      where: { userId, status: "SCORED", passed: true, assessment: { purpose: "RANK_TECHNICAL", targetRankId } },
    });
    const projects = await db.project.findMany({
      where: { ownerId: userId, status: "PUBLISHED" },
      select: { revision: true, submissions: { select: { number: true, revision: true, status: true, submittedAt: true, decidedAt: true, review: { select: { criteria: true } } } } },
    });
    const verified = projects.filter((p) => verificationState(p.revision, p.submissions) === "VERIFIED");
    const quality = verified.flatMap(({ revision, submissions }) => {
      const approved = latestSubmission(submissions.filter((s) => s.status === "APPROVED" && s.revision === revision));
      return qualityOfRatings((approved?.review?.criteria ?? []) as unknown as CriterionResult[]) ?? [];
    });
    return {
      xp, rep,
      verifiedSkillLevels: skills.map((s) => levelRank(s.level)),
      verifiedProjects: verified.length,
      averageCodeQuality: quality.length === 0 ? null : Math.floor(quality.reduce((sum, q) => sum + q, 0) / quality.length),
      passedTechnicalAssessment: passedRankAssessment > 0,
      activeWeeks: distinctWeeks(await this.activity(userId, db)),
      mentorApproved: false,
    };
  }

  private async activity(userId: string, db: Db): Promise<(Date | null)[]> {
    const practice = await db.practiceCompletion.findMany({ where: { userId }, select: { completedAt: true } });
    const attempts = await db.assessmentAttempt.findMany({ where: { userId, submittedAt: { not: null } }, select: { submittedAt: true } });
    const tickets = await db.ticketAssignment.findMany({ where: { userId, completedAt: { not: null } }, select: { completedAt: true } });
    const projects = await db.projectSubmission.findMany({ where: { submittedById: userId }, select: { submittedAt: true } });
    return [...practice.map((p) => p.completedAt), ...attempts.map((a) => a.submittedAt), ...tickets.map((t) => t.completedAt), ...projects.map((p) => p.submittedAt)];
  }
}

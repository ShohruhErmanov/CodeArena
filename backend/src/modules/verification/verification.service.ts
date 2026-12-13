import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { LEVEL_NAMES, levelRank } from "../skills/domain/levels.js";
import { SkillProgressService } from "../skills/skill-progress.service.js";
import type { CreateVerificationDto, ReviewDecisionDto, ReviewQueueQuery } from "./dto/verification.dto.js";

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly progress: SkillProgressService,
  ) {}

  /** Opens a mentor review for a level that needs one, based on the developer's own passed attempt. */
  async request(userId: string, dto: CreateVerificationDto, ip: string | null) {
    const attempt = await this.prisma.assessmentAttempt.findFirst({
      where: { id: dto.attemptId, userId },
      include: { assessment: { select: { purpose: true, skillId: true, level: true, title: true } }, verificationRequest: { select: { id: true } } },
    });
    if (!attempt) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Attempt not found");
    const { assessment } = attempt;
    if (assessment.purpose !== "SKILL_LEVEL" || !assessment.skillId || !assessment.level) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Only skill assessments can be submitted for verification");
    }
    if (attempt.status !== "SCORED" || attempt.passed !== true) {
      throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, "NOT_ELIGIBLE", "Only a passed attempt can be submitted for verification");
    }
    if (attempt.verificationRequest) throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "This attempt was already submitted for verification");

    const skillId = assessment.skillId;
    const level = assessment.level;
    const rule = await this.prisma.skillLevelRequirement.findUniqueOrThrow({ where: { skillId_level: { skillId, level } } });
    if (!rule.requiresMentorReview && !rule.requiresEvidence) {
      throw new ApiError(HttpStatus.CONFLICT, "VERIFICATION_NOT_REQUIRED", "This level is verified automatically by passing its assessment");
    }
    if (rule.requiresEvidence && !dto.evidenceUrl) {
      throw new ApiError(HttpStatus.BAD_REQUEST, "EVIDENCE_REQUIRED", "This level needs a link to project evidence");
    }
    const current = await this.prisma.developerSkill.findUnique({ where: { userId_skillId: { userId, skillId } } });
    const have = current ? levelRank(current.level) : 0;
    if (have >= levelRank(level)) throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "You already hold this level");
    if (have !== levelRank(level) - 1) throw new ApiError(HttpStatus.UNPROCESSABLE_ENTITY, "NOT_ELIGIBLE", "Verify the previous level first");

    try {
      return await this.prisma.$transaction(async (tx) => {
        const request = await tx.skillVerificationRequest.create({
          data: { userId, skillId, level, attemptId: attempt.id, evidenceUrl: dto.evidenceUrl ?? null, evidenceNotes: dto.evidenceNotes ?? null },
        });
        await this.progress.recordEvent(tx, { userId, skillId, level, eventType: "VERIFICATION_REQUESTED", attemptId: attempt.id, requestId: request.id, actorUserId: userId, note: `Submitted ${assessment.title} for mentor review` });
        await this.audit.record({ actorUserId: userId, action: "SKILL_VERIFICATION_REQUESTED", entityType: "SkillVerificationRequest", entityId: request.id, metadata: { skillId, level, attemptId: attempt.id }, ipAddress: ip }, tx);
        return request;
      });
    } catch (error) {
      // Partial unique index: one pending request per developer, skill and level.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "A review for this level is already pending");
      }
      throw error;
    }
  }

  async withdraw(userId: string, requestId: string, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.skillVerificationRequest.findFirst({ where: { id: requestId, userId } });
      if (!request) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Verification request not found");
      const changed = await tx.skillVerificationRequest.updateMany({ where: { id: request.id, status: "PENDING_REVIEW" }, data: { status: "WITHDRAWN", decidedAt: new Date() } });
      if (changed.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "ALREADY_DECIDED", "This request is no longer pending");
      await this.progress.recordEvent(tx, { userId, skillId: request.skillId, level: request.level, eventType: "VERIFICATION_WITHDRAWN", requestId: request.id, actorUserId: userId });
      await this.audit.record({ actorUserId: userId, action: "SKILL_VERIFICATION_WITHDRAWN", entityType: "SkillVerificationRequest", entityId: request.id, ipAddress: ip }, tx);
      return { id: request.id, status: "WITHDRAWN" as const };
    });
  }

  // ───────────── Mentor review (MENTOR, ADMIN, SUPER_ADMIN) ─────────────

  /** The review queue. A reviewer never sees their own requests here. */
  async queue(reviewer: RequestUser, query: ReviewQueueQuery) {
    const where: Prisma.SkillVerificationRequestWhereInput = { status: query.status ?? "PENDING_REVIEW", userId: { not: reviewer.id } };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.skillVerificationRequest.findMany({
        where,
        orderBy: { createdAt: "asc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          level: true,
          status: true,
          createdAt: true,
          evidenceUrl: true,
          skill: { select: { code: true, name: true, category: { select: { name: true } } } },
          user: { select: { profile: { select: { displayName: true, rank: { select: { title: true } } } } } },
          attempt: { select: { score: true } },
        },
      }),
      this.prisma.skillVerificationRequest.count({ where }),
    ]);
    return new Paginated(
      rows.map(({ user, ...r }) => ({ ...r, levelName: LEVEL_NAMES[r.level], developer: user.profile })),
      { page: query.page, pageSize: query.pageSize, total },
    );
  }

  async detail(reviewer: RequestUser, requestId: string) {
    const request = await this.prisma.skillVerificationRequest.findUnique({
      where: { id: requestId },
      include: {
        skill: { select: { code: true, name: true, description: true, learningObjectives: true } },
        user: { select: { id: true, profile: { select: { displayName: true, rank: { select: { title: true } } } } } },
        attempt: {
          select: {
            id: true,
            score: true,
            passed: true,
            submittedAt: true,
            submission: true,
            result: true,
            assessment: { select: { title: true, kind: true, passingScore: true, questions: { orderBy: { sortOrder: "asc" }, select: { id: true, prompt: true } } } },
          },
        },
        reviews: { orderBy: { createdAt: "desc" }, select: { decision: true, feedback: true, createdAt: true, reviewer: { select: { profile: { select: { displayName: true } } } } } },
      },
    });
    if (!request) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Verification request not found");
    if (request.userId === reviewer.id) throw new ApiError(HttpStatus.FORBIDDEN, "SELF_REVIEW_FORBIDDEN", "You cannot review your own verification");
    const rule = await this.prisma.skillLevelRequirement.findUnique({ where: { skillId_level: { skillId: request.skillId, level: request.level } } });
    return {
      id: request.id,
      status: request.status,
      level: request.level,
      levelName: LEVEL_NAMES[request.level],
      createdAt: request.createdAt,
      decidedAt: request.decidedAt,
      evidenceUrl: request.evidenceUrl,
      evidenceNotes: request.evidenceNotes,
      requirement: rule ? { description: rule.description, requiresEvidence: rule.requiresEvidence, requiresMentorReview: rule.requiresMentorReview } : null,
      skill: request.skill,
      developer: request.user.profile,
      attempt: request.attempt,
      reviews: request.reviews.map((r) => ({ decision: r.decision, feedback: r.feedback, createdAt: r.createdAt, reviewer: r.reviewer.profile?.displayName ?? "Mentor" })),
    };
  }

  /**
   * Records a decision exactly once (conditional status update) and, on approval,
   * grants the level in the same transaction. Self-review is forbidden for every role.
   */
  async decide(reviewer: RequestUser, requestId: string, dto: ReviewDecisionDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.skillVerificationRequest.findUnique({
        where: { id: requestId },
        include: { attempt: { select: { userId: true, status: true, passed: true } }, skill: { select: { name: true } } },
      });
      if (!request) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Verification request not found");
      if (request.userId === reviewer.id) throw new ApiError(HttpStatus.FORBIDDEN, "SELF_REVIEW_FORBIDDEN", "You cannot review your own verification");
      if (dto.decision === "APPROVED" && (!request.attempt || request.attempt.userId !== request.userId || request.attempt.status !== "SCORED" || !request.attempt.passed)) {
        throw new ApiError(HttpStatus.CONFLICT, "CONFLICT", "The assessment attempt behind this request is not a passed attempt");
      }

      const status = dto.decision === "APPROVED" ? "APPROVED" : "REJECTED";
      const changed = await tx.skillVerificationRequest.updateMany({ where: { id: request.id, status: "PENDING_REVIEW" }, data: { status, decidedAt: new Date() } });
      if (changed.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "ALREADY_DECIDED", "This request has already been decided");

      await tx.skillReview.create({ data: { requestId: request.id, reviewerId: reviewer.id, decision: dto.decision, feedback: dto.feedback } });
      if (dto.decision === "APPROVED") {
        await this.progress.grantLevel(tx, {
          userId: request.userId,
          skillId: request.skillId,
          level: request.level,
          actorUserId: reviewer.id,
          attemptId: request.attemptId,
          requestId: request.id,
          note: `Approved by mentor review`,
          ip,
        });
      } else {
        await this.progress.recordEvent(tx, {
          userId: request.userId,
          skillId: request.skillId,
          level: request.level,
          eventType: "VERIFICATION_REJECTED",
          requestId: request.id,
          actorUserId: reviewer.id,
          note: dto.feedback.slice(0, 500),
        });
      }
      await this.audit.record(
        { actorUserId: reviewer.id, action: "SKILL_REVIEW_DECIDED", entityType: "SkillVerificationRequest", entityId: request.id, metadata: { decision: dto.decision, developer: request.userId, skill: request.skill.name, level: request.level }, ipAddress: ip },
        tx,
      );
      return { id: request.id, status, decision: dto.decision };
    });
  }
}

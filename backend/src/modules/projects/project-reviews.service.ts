import { HttpStatus, Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import type { RequestUser } from "../../common/auth/request-user.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { REP } from "../../config/progression.js";
import { AuditService } from "../audit/audit.service.js";
import { RepLedgerService } from "../xp/rep-ledger.service.js";
import { checkCriteria, checkFeedback, REVIEW_CRITERIA } from "./domain/review.js";
import type { ProjectReviewDto, SubmissionQueueQuery } from "./dto/projects.dto.js";
import { notFound, readSnapshot } from "./project-views.js";

const DEVELOPER_SELECT = { profile: { select: { displayName: true, rank: { select: { code: true, title: true } } } } } satisfies Prisma.UserSelect;

/**
 * Mentor verification of project submissions (MENTOR, ADMIN, SUPER_ADMIN).
 * - A reviewer never sees or decides a submission of their own project.
 * - A decision is recorded exactly once: a conditional status update plus a unique
 *   review per submission; the review row is append-only.
 * - An approval brings the owner REP, once per project. It grants no XP, skill level or rank.
 */
@Injectable()
export class ProjectReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly rep: RepLedgerService,
  ) {}

  criteria() {
    return REVIEW_CRITERIA;
  }

  async queue(reviewer: RequestUser, query: SubmissionQueueQuery) {
    const where: Prisma.ProjectSubmissionWhereInput = { status: query.status ?? "PENDING_REVIEW", project: { ownerId: { not: reviewer.id } } };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.projectSubmission.findMany({
        where,
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: { id: true, number: true, status: true, snapshot: true, submittedAt: true, decidedAt: true, project: { select: { owner: { select: DEVELOPER_SELECT } } } },
      }),
      this.prisma.projectSubmission.count({ where }),
    ]);
    return new Paginated(
      rows.map((r) => {
        const snapshot = readSnapshot(r.snapshot);
        return {
          id: r.id,
          number: r.number,
          status: r.status,
          submittedAt: r.submittedAt,
          decidedAt: r.decidedAt,
          title: snapshot.title,
          shortDescription: snapshot.shortDescription,
          technologies: snapshot.technologies,
          skills: snapshot.skills,
          developer: r.project.owner.profile,
        };
      }),
      { page: query.page, pageSize: query.pageSize, total },
    );
  }

  /** The frozen snapshot plus the project's earlier submissions and their reviews. */
  async detail(reviewer: RequestUser, submissionId: string) {
    const submission = await this.prisma.projectSubmission.findUnique({
      where: { id: submissionId },
      select: {
        id: true,
        number: true,
        status: true,
        snapshot: true,
        submittedAt: true,
        decidedAt: true,
        projectId: true,
        project: { select: { ownerId: true, owner: { select: DEVELOPER_SELECT } } },
      },
    });
    if (!submission) throw notFound("Submission");
    if (submission.project.ownerId === reviewer.id) throw new ApiError(HttpStatus.FORBIDDEN, "SELF_REVIEW_FORBIDDEN", "You cannot review your own project");
    const history = await this.prisma.projectSubmission.findMany({
      where: { projectId: submission.projectId },
      orderBy: { number: "desc" },
      select: {
        id: true,
        number: true,
        status: true,
        submittedAt: true,
        decidedAt: true,
        review: { select: { decision: true, feedback: true, criteria: true, createdAt: true, reviewer: { select: { profile: { select: { displayName: true } } } } } },
      },
    });
    return {
      id: submission.id,
      number: submission.number,
      status: submission.status,
      submittedAt: submission.submittedAt,
      decidedAt: submission.decidedAt,
      snapshot: readSnapshot(submission.snapshot),
      developer: submission.project.owner.profile,
      criteria: REVIEW_CRITERIA,
      history: history.map(({ review, ...h }) => ({
        ...h,
        review: review ? { decision: review.decision, feedback: review.feedback, criteria: review.criteria, createdAt: review.createdAt, reviewer: review.reviewer.profile?.displayName ?? "Mentor" } : null,
      })),
    };
  }

  async decide(reviewer: RequestUser, submissionId: string, dto: ProjectReviewDto, ip: string | null) {
    const criteria = checkCriteria(dto.criteria, dto.decision);
    const feedbackProblem = checkFeedback(dto.feedback, dto.decision);
    const problems = [...(criteria.ok ? [] : criteria.problems), ...(feedbackProblem ? [feedbackProblem] : [])];
    if (problems.length > 0 || !criteria.ok) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "The review is incomplete", problems);

    return this.prisma.$transaction(async (tx) => {
      const submission = await tx.projectSubmission.findUnique({ where: { id: submissionId }, select: { id: true, number: true, projectId: true, project: { select: { ownerId: true, title: true } } } });
      if (!submission) throw notFound("Submission");
      if (submission.project.ownerId === reviewer.id) throw new ApiError(HttpStatus.FORBIDDEN, "SELF_REVIEW_FORBIDDEN", "You cannot review your own project");
      // Serialise with the owner's archive/withdraw on the same project.
      await tx.$queryRaw`SELECT id FROM projects WHERE id = ${submission.projectId}::uuid FOR UPDATE`;

      const changed = await tx.projectSubmission.updateMany({ where: { id: submission.id, status: "PENDING_REVIEW" }, data: { status: dto.decision, decidedAt: new Date() } });
      if (changed.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "ALREADY_DECIDED", "This submission has already been decided or withdrawn");

      await tx.projectReview.create({
        data: { submissionId: submission.id, reviewerId: reviewer.id, decision: dto.decision, feedback: dto.feedback, criteria: criteria.criteria as unknown as Prisma.InputJsonValue },
      });
      await tx.projectEvent.create({
        data: { projectId: submission.projectId, actorUserId: reviewer.id, eventType: "REVIEWED", submissionId: submission.id, note: `Submission ${submission.number}: ${dto.decision.replace("_", " ").toLowerCase()}` },
      });
      if (dto.decision === "APPROVED") await this.rep.grantOnce(tx, { userId: submission.project.ownerId, amount: REP.project, source: "PROJECT", sourceId: submission.projectId });
      await this.audit.record(
        { actorUserId: reviewer.id, action: "PROJECT_REVIEW_DECIDED", entityType: "ProjectSubmission", entityId: submission.id, metadata: { decision: dto.decision, projectId: submission.projectId, developer: submission.project.ownerId }, ipAddress: ip },
        tx,
      );
      return { id: submission.id, status: dto.decision, decision: dto.decision };
    });
  }
}

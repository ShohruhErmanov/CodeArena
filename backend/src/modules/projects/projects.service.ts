import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type ProjectEventType } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { canArchive, canEdit, canPublish, canRestore, canSubmit, restoredStatus, verificationState, type Verdict } from "./domain/lifecycle.js";
import { PROJECT_LIMITS } from "./domain/validation.js";
import type { CreateProjectDto, ProjectListQuery, UpdateProjectDto } from "./dto/projects.dto.js";
import { buildSnapshot, notFound, PROJECT_SELECT, readSnapshot, toOwnerView, type ProjectRow } from "./project-views.js";

type Tx = Prisma.TransactionClient;

/** Content fields: changing any of them makes a new revision (and makes an earlier approval outdated). */
type ContentField = "title" | "shortDescription" | "description" | "category" | "repositoryUrl" | "demoUrl" | "technologies" | "skills";

function refuse(verdict: Verdict): void {
  if (verdict.allowed) return;
  const status = verdict.code === "NOT_ELIGIBLE" ? HttpStatus.UNPROCESSABLE_ENTITY : HttpStatus.CONFLICT;
  throw new ApiError(status, verdict.code ?? "NOT_ELIGIBLE", verdict.message ?? "This action is not allowed now");
}

/**
 * Developer-owned projects. Every method takes the owner id from the session and
 * scopes every query by it, so another developer's project id answers 404 (no IDOR,
 * no enumeration). Lifecycle changes lock the project row (SELECT … FOR UPDATE), run
 * in one transaction with their history event and audit entry, and never touch XP,
 * REP, skill levels or ranks.
 */
@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** The technology catalogue developers choose from. */
  async technologies() {
    return this.prisma.technology.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { code: true, name: true } });
  }

  async list(ownerId: string, query: ProjectListQuery) {
    const where: Prisma.ProjectWhereInput = {
      ownerId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search ? { OR: [{ title: { contains: query.search, mode: "insensitive" } }, { shortDescription: { contains: query.search, mode: "insensitive" } }] } : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.project.findMany({ where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize, select: PROJECT_SELECT }),
      this.prisma.project.count({ where }),
    ]);
    return new Paginated(rows.map(toOwnerView), { page: query.page, pageSize: query.pageSize, total });
  }

  /** Dashboard counts and recent activity, all from the database. */
  async summary(ownerId: string) {
    const [byStatus, projects, recent] = await Promise.all([
      this.prisma.project.groupBy({ by: ["status"], where: { ownerId }, _count: { _all: true } }),
      this.prisma.project.findMany({ where: { ownerId }, select: { revision: true, submissions: { select: { number: true, revision: true, status: true, submittedAt: true, decidedAt: true } } } }),
      this.prisma.projectEvent.findMany({
        where: { project: { ownerId } },
        orderBy: { id: "desc" },
        take: 8,
        select: { id: true, eventType: true, note: true, createdAt: true, project: { select: { id: true, title: true } } },
      }),
    ]);
    const count = (status: string) => byStatus.find((g) => g.status === status)?._count._all ?? 0;
    const states = projects.map((p) => verificationState(p.revision, p.submissions));
    return {
      total: projects.length,
      drafts: count("DRAFT"),
      published: count("PUBLISHED"),
      archived: count("ARCHIVED"),
      pendingReview: states.filter((s) => s === "PENDING_REVIEW").length,
      verified: states.filter((s) => s === "VERIFIED").length,
      recentActivity: recent.map((e) => ({ id: e.id.toString(), eventType: e.eventType, note: e.note, createdAt: e.createdAt, project: e.project })),
    };
  }

  async get(ownerId: string, projectId: string) {
    return toOwnerView(await this.load(this.prisma, ownerId, projectId));
  }

  async create(ownerId: string, dto: CreateProjectDto, ip: string | null) {
    const owned = await this.prisma.project.count({ where: { ownerId } });
    if (owned >= PROJECT_LIMITS.projectsPerOwner) {
      throw new ApiError(HttpStatus.CONFLICT, "PROJECT_LIMIT_REACHED", `You can have at most ${PROJECT_LIMITS.projectsPerOwner} projects. Archive or reuse an existing one.`);
    }
    const [technologyIds, skillIds] = await Promise.all([this.resolveTechnologies(dto.technologies), this.resolveSkills(dto.skills)]);
    const row = await this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          ownerId,
          title: dto.title,
          shortDescription: dto.shortDescription,
          description: dto.description,
          category: dto.category ?? null,
          repositoryUrl: dto.repositoryUrl ?? null,
          demoUrl: dto.demoUrl ?? null,
          visibility: dto.visibility ?? "PRIVATE",
          technologies: { create: technologyIds.map((technologyId, sortOrder) => ({ technologyId, sortOrder })) },
          skills: { create: skillIds.map((skillId) => ({ skillId })) },
        },
        select: { id: true },
      });
      await this.event(tx, project.id, ownerId, "CREATED");
      await this.audit.record({ actorUserId: ownerId, action: "PROJECT_CREATED", entityType: "Project", entityId: project.id, ipAddress: ip }, tx);
      return this.load(tx, ownerId, project.id);
    });
    return toOwnerView(row);
  }

  /**
   * Content edits make a new revision. They are refused while a submission waits for
   * review (the mentor reviews a frozen snapshot) and while archived. A visibility
   * change alone is not a content change and is allowed at any time.
   */
  async update(ownerId: string, projectId: string, dto: UpdateProjectDto, ip: string | null) {
    const [technologyIds, skillIds] = await Promise.all([
      dto.technologies ? this.resolveTechnologies(dto.technologies) : Promise.resolve(null),
      dto.skills ? this.resolveSkills(dto.skills) : Promise.resolve(null),
    ]);
    const row = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, ownerId, projectId);
      const current = await this.load(tx, ownerId, projectId);
      if (dto.revision !== undefined && dto.revision !== current.revision) {
        throw new ApiError(HttpStatus.CONFLICT, "CONCURRENT_UPDATE", "This project changed since you opened it. Reload it and apply your edits again.");
      }
      const changed = this.changedContent(current, dto);
      const visibilityChanged = dto.visibility !== undefined && dto.visibility !== current.visibility;
      if (changed.length === 0 && !visibilityChanged) return current;
      if (changed.length > 0) refuse(canEdit(current.status, current.submissions));

      const data: Prisma.ProjectUpdateInput = {};
      if (changed.includes("title")) data.title = dto.title;
      if (changed.includes("shortDescription")) data.shortDescription = dto.shortDescription;
      if (changed.includes("description")) data.description = dto.description;
      if (changed.includes("category")) data.category = dto.category ?? null;
      if (changed.includes("repositoryUrl")) data.repositoryUrl = dto.repositoryUrl ?? null;
      if (changed.includes("demoUrl")) data.demoUrl = dto.demoUrl ?? null;
      if (visibilityChanged) data.visibility = dto.visibility;
      if (changed.length > 0) data.revision = { increment: 1 };
      if (technologyIds && changed.includes("technologies")) {
        data.technologies = { deleteMany: {}, create: technologyIds.map((technologyId, sortOrder) => ({ technologyId, sortOrder })) };
      }
      if (skillIds && changed.includes("skills")) data.skills = { deleteMany: {}, create: skillIds.map((skillId) => ({ skillId })) };
      await tx.project.update({ where: { id: current.id }, data });

      const fields = [...changed, ...(visibilityChanged ? ["visibility"] : [])];
      const note = [changed.length > 0 ? `Edited ${changed.join(", ")}` : null, visibilityChanged ? `Visibility ${dto.visibility}` : null].filter(Boolean).join("; ");
      await this.event(tx, current.id, ownerId, "UPDATED", { note });
      await this.audit.record({ actorUserId: ownerId, action: "PROJECT_UPDATED", entityType: "Project", entityId: current.id, metadata: { fields, revision: current.revision + (changed.length > 0 ? 1 : 0) }, ipAddress: ip }, tx);
      return this.load(tx, ownerId, current.id);
    });
    return toOwnerView(row);
  }

  async publish(ownerId: string, projectId: string, ip: string | null) {
    return this.transition(ownerId, projectId, ip, (current) => {
      refuse(canPublish(current.status));
      return { data: { status: "PUBLISHED", publishedAt: current.publishedAt ?? new Date() }, event: "PUBLISHED", audit: "PROJECT_PUBLISHED", metadata: { restored: false } };
    });
  }

  /** Archiving withdraws a pending submission in the same transaction. */
  async archive(ownerId: string, projectId: string, ip: string | null) {
    return this.transition(ownerId, projectId, ip, async (current, tx) => {
      refuse(canArchive(current.status));
      const pending = current.submissions.find((s) => s.status === "PENDING_REVIEW");
      if (pending) await this.withdrawPending(tx, ownerId, current.id, pending.id, ip, "Withdrawn because the project was archived");
      return { data: { status: "ARCHIVED", archivedAt: new Date() }, event: "ARCHIVED", audit: "PROJECT_ARCHIVED", metadata: { withdrewSubmission: pending?.id ?? null } };
    });
  }

  /** Back to PUBLISHED if it was ever published, otherwise to DRAFT. */
  async restore(ownerId: string, projectId: string, ip: string | null) {
    return this.transition(ownerId, projectId, ip, (current) => {
      refuse(canRestore(current.status));
      const status = restoredStatus(current.publishedAt);
      return { data: { status, archivedAt: null }, event: "RESTORED", audit: "PROJECT_PUBLISHED", metadata: { restored: true, status } };
    });
  }

  /**
   * Freezes the current content into a new numbered submission for mentor review.
   * Two simultaneous submissions cannot both succeed: the project row is locked, and
   * a partial unique index allows one pending submission per project.
   */
  async submit(ownerId: string, projectId: string, ip: string | null) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await this.lock(tx, ownerId, projectId);
        const current = await this.load(tx, ownerId, projectId);
        refuse(canSubmit(current.status, current.revision, current.submissions, PROJECT_LIMITS.submissionsPerProject));
        const number = current.submissions.reduce((max, s) => Math.max(max, s.number), 0) + 1;
        const submission = await tx.projectSubmission.create({
          data: { projectId: current.id, submittedById: ownerId, number, revision: current.revision, snapshot: buildSnapshot(current) as unknown as Prisma.InputJsonValue },
          select: { id: true, number: true, status: true, submittedAt: true },
        });
        await this.event(tx, current.id, ownerId, "SUBMITTED", { submissionId: submission.id, note: `Submission ${number} sent for mentor review` });
        await this.audit.record({ actorUserId: ownerId, action: "PROJECT_SUBMITTED", entityType: "ProjectSubmission", entityId: submission.id, metadata: { projectId: current.id, number, revision: current.revision }, ipAddress: ip }, tx);
        return submission;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ApiError(HttpStatus.CONFLICT, "SUBMISSION_PENDING", "This project is already waiting for mentor review");
      }
      throw error;
    }
  }

  async withdraw(ownerId: string, projectId: string, submissionId: string, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, ownerId, projectId);
      const submission = await tx.projectSubmission.findFirst({ where: { id: submissionId, projectId, project: { ownerId } }, select: { id: true } });
      if (!submission) throw notFound("Submission");
      await this.withdrawPending(tx, ownerId, projectId, submission.id, ip, "Withdrawn by the developer");
      return { id: submission.id, status: "WITHDRAWN" as const };
    });
  }

  /** Every submission of your project with its frozen snapshot and the mentor's review. */
  async submissions(ownerId: string, projectId: string) {
    await this.load(this.prisma, ownerId, projectId);
    const rows = await this.prisma.projectSubmission.findMany({
      where: { projectId, project: { ownerId } },
      orderBy: { number: "desc" },
      select: {
        id: true,
        number: true,
        revision: true,
        status: true,
        snapshot: true,
        submittedAt: true,
        decidedAt: true,
        review: { select: { decision: true, feedback: true, criteria: true, createdAt: true, reviewer: { select: { profile: { select: { displayName: true } } } } } },
      },
    });
    return rows.map(({ review, snapshot, ...s }) => ({
      ...s,
      snapshot: readSnapshot(snapshot),
      review: review ? { decision: review.decision, feedback: review.feedback, criteria: review.criteria, createdAt: review.createdAt, reviewer: review.reviewer.profile?.displayName ?? "Mentor" } : null,
    }));
  }

  /** Owner-visible history (append-only), newest first. */
  async history(ownerId: string, projectId: string, page: number, pageSize: number) {
    await this.load(this.prisma, ownerId, projectId);
    const where = { projectId, project: { ownerId } } satisfies Prisma.ProjectEventWhereInput;
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.projectEvent.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { id: true, eventType: true, note: true, submissionId: true, createdAt: true, actor: { select: { id: true, profile: { select: { displayName: true } } } } },
      }),
      this.prisma.projectEvent.count({ where }),
    ]);
    return new Paginated(
      rows.map((e) => ({
        id: e.id.toString(),
        eventType: e.eventType,
        note: e.note,
        submissionId: e.submissionId,
        createdAt: e.createdAt,
        actor: e.actor ? (e.actor.id === ownerId ? "You" : (e.actor.profile?.displayName ?? "Mentor")) : "CodeArena",
      })),
      { page, pageSize, total },
    );
  }

  // ───────────── internals ─────────────

  private async transition(
    ownerId: string,
    projectId: string,
    ip: string | null,
    decide: (current: ProjectRow, tx: Tx) => Promise<TransitionPlan> | TransitionPlan,
  ) {
    const row = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, ownerId, projectId);
      const current = await this.load(tx, ownerId, projectId);
      const plan = await decide(current, tx);
      await tx.project.update({ where: { id: current.id }, data: plan.data });
      await this.event(tx, current.id, ownerId, plan.event);
      await this.audit.record({ actorUserId: ownerId, action: plan.audit, entityType: "Project", entityId: current.id, metadata: plan.metadata, ipAddress: ip }, tx);
      return this.load(tx, ownerId, current.id);
    });
    return toOwnerView(row);
  }

  private async withdrawPending(tx: Tx, ownerId: string, projectId: string, submissionId: string, ip: string | null, note: string) {
    const changed = await tx.projectSubmission.updateMany({ where: { id: submissionId, projectId, status: "PENDING_REVIEW" }, data: { status: "WITHDRAWN", decidedAt: new Date() } });
    if (changed.count !== 1) throw new ApiError(HttpStatus.CONFLICT, "ALREADY_DECIDED", "This submission is no longer waiting for review");
    await this.event(tx, projectId, ownerId, "WITHDRAWN", { submissionId, note });
    await this.audit.record({ actorUserId: ownerId, action: "PROJECT_SUBMISSION_WITHDRAWN", entityType: "ProjectSubmission", entityId: submissionId, metadata: { projectId }, ipAddress: ip }, tx);
  }

  /** Locks the owner's project row for the rest of the transaction; 404 for anyone else's. */
  private async lock(tx: Tx, ownerId: string, projectId: string): Promise<void> {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`SELECT id FROM projects WHERE id = ${projectId}::uuid AND owner_id = ${ownerId}::uuid FOR UPDATE`;
    if (rows.length === 0) throw notFound();
  }

  private async load(db: Tx | PrismaService, ownerId: string, projectId: string): Promise<ProjectRow> {
    const row = await db.project.findFirst({ where: { id: projectId, ownerId }, select: PROJECT_SELECT });
    if (!row) throw notFound();
    return row;
  }

  private async event(tx: Tx, projectId: string, actorUserId: string, eventType: ProjectEventType, extra: { submissionId?: string; note?: string } = {}) {
    await tx.projectEvent.create({ data: { projectId, actorUserId, eventType, submissionId: extra.submissionId ?? null, note: extra.note ? extra.note.slice(0, 500) : null } });
  }

  private changedContent(current: ProjectRow, dto: UpdateProjectDto): Array<ContentField> {
    const changed: Array<ContentField> = [];
    const differs = <T>(next: T | undefined, now: T) => next !== undefined && next !== now;
    if (differs(dto.title, current.title)) changed.push("title");
    if (differs(dto.shortDescription, current.shortDescription)) changed.push("shortDescription");
    if (differs(dto.description, current.description)) changed.push("description");
    if (dto.category !== undefined && (dto.category ?? null) !== current.category) changed.push("category");
    if (dto.repositoryUrl !== undefined && (dto.repositoryUrl ?? null) !== current.repositoryUrl) changed.push("repositoryUrl");
    if (dto.demoUrl !== undefined && (dto.demoUrl ?? null) !== current.demoUrl) changed.push("demoUrl");
    if (dto.technologies && dto.technologies.join(",") !== current.technologies.map((t) => t.technology.code).join(",")) changed.push("technologies");
    if (dto.skills && [...dto.skills].sort().join(",") !== current.skills.map((s) => s.skill.code).sort().join(",")) changed.push("skills");
    return changed;
  }

  /** Catalogue ids in the order given. Unknown or retired codes are a validation error, never a new tag. */
  private async resolveTechnologies(codes: readonly string[]): Promise<number[]> {
    const rows = await this.prisma.technology.findMany({ where: { code: { in: [...codes] }, isActive: true }, select: { id: true, code: true } });
    const byCode = new Map(rows.map((r) => [r.code, r.id]));
    const unknown = codes.filter((c) => !byCode.has(c));
    if (unknown.length > 0) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Unknown technology", unknown.map((c) => `Unknown technology: ${c}`));
    return codes.map((c) => byCode.get(c)!);
  }

  /** Existing, active CodeArena skills only. Linking a skill claims it; it never verifies it. */
  private async resolveSkills(codes: readonly string[]): Promise<number[]> {
    const rows = await this.prisma.skill.findMany({ where: { code: { in: [...codes] }, isActive: true }, select: { id: true, code: true } });
    const byCode = new Map(rows.map((r) => [r.code, r.id]));
    const unknown = codes.filter((c) => !byCode.has(c));
    if (unknown.length > 0) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Unknown skill", unknown.map((c) => `Unknown or inactive skill: ${c}`));
    return codes.map((c) => byCode.get(c)!);
  }
}

interface TransitionPlan {
  data: Prisma.ProjectUpdateInput;
  event: ProjectEventType;
  audit: "PROJECT_PUBLISHED" | "PROJECT_ARCHIVED";
  metadata: Prisma.InputJsonValue;
}

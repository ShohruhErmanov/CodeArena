import { Injectable } from "@nestjs/common";
import { Prisma, type Assessment, type AuditAction } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { questionRows, type PracticalContent } from "../skills/domain/content.js";
import type { AuthoringQuery, DraftDto, SaveDraftDto } from "./dto/authoring.dto.js";
import { checkRevision, conflict, detailInclude, draftFields, newVersion, publicationErrors,
  publicPractical, publicQuestion, type Detail } from "./authoring.js";

type Tx = Prisma.TransactionClient;
type Actor = { id: string; ip: string | null };
const summary = {
  id: true, series: true, title: true, level: true, kind: true, version: true, revision: true,
  status: true, updatedAt: true, publishedAt: true, archivedAt: true, authorId: true, publisherId: true,
  skill: { select: { code: true, name: true } }, targetRank: { select: { title: true, code: true } },
  _count: { select: { questions: true, attempts: true } },
} satisfies Prisma.AssessmentSelect;

@Injectable()
export class AuthoringService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async list({ search, level, skillCode, kind, status, page, pageSize }: AuthoringQuery) {
    const where: Prisma.AssessmentWhereInput = {
      level, kind, status, skill: skillCode ? { code: skillCode } : undefined,
      ...(search ? { OR: [
        { title: { contains: search, mode: "insensitive" } },
        { skill: { name: { contains: search, mode: "insensitive" } } },
        { code: { contains: search, mode: "insensitive" } },
      ] } : {}),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.assessment.findMany({ where, select: summary, orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize, take: pageSize }),
      this.prisma.assessment.count({ where }),
    ]);
    return new Paginated(rows, { page, pageSize, total });
  }

  async detail(id: number, db: Tx = this.prisma) {
    const row = await db.assessment.findUnique({ where: { id }, include: detailInclude });
    if (!row) throw new ApiError(404, "NOT_FOUND", "Assessment not found");
    return row;
  }

  async history(id: number) {
    const { series } = await this.detail(id);
    const versions = await this.prisma.assessment.findMany({ where: { series }, select: summary, orderBy: { version: "desc" } });
    const events = await this.prisma.auditLog.findMany({
      where: { entityType: "Assessment", entityId: { in: versions.map((v) => String(v.id)) } },
      select: { createdAt: true, action: true, entityId: true, actorUserId: true, metadata: true },
      orderBy: { id: "desc" }, take: 100,
    });
    return { versions, events };
  }

  async preview(id: number) {
    const row = await this.detail(id);
    return { status: row.status, title: row.title, instructions: row.instructions, passingScore: row.passingScore,
      timeLimitSeconds: row.timeLimitSeconds, maxAttemptsPerDay: row.maxAttemptsPerDay,
      questions: row.questions.map(publicQuestion),
      practical: publicPractical(row.practical as unknown as PracticalContent | null) };
  }

  private async target(tx: Tx, dto: DraftDto) {
    if (dto.rankCode && !dto.skillCode && !dto.level) {
      const rank = await tx.developerRank.findUnique({ where: { code: dto.rankCode } });
      if (rank && rank.level > 1) return { purpose: "RANK_TECHNICAL" as const, targetRankId: rank.id, skillId: null, level: null };
    } else if (dto.skillCode && dto.level && !dto.rankCode) {
      const rule = await tx.skillLevelRequirement.findFirst({ where: { skill: { code: dto.skillCode }, level: dto.level } });
      if (rule) return { purpose: "SKILL_LEVEL" as const, skillId: rule.skillId, level: rule.level, targetRankId: null };
    }
    throw new ApiError(400, "VALIDATION_FAILED", "Choose a skill and level or a promotion rank.");
  }

  private record(tx: Tx, actor: Actor, row: Assessment, action: AuditAction) {
    return this.audit.record({ action, actorUserId: actor.id, ipAddress: actor.ip, entityType: "Assessment",
      entityId: String(row.id), metadata: { version: row.version, revision: row.revision, series: row.series } }, tx);
  }

  create(dto: DraftDto, actor: Actor) {
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.assessment.create({
        data: { ...newVersion(), ...draftFields(dto), ...await this.target(tx, dto), authorId: actor.id,
          practical: dto.practical as unknown as Prisma.InputJsonValue | undefined,
          questions: { create: questionRows(dto.questions) } },
        include: detailInclude,
      });
      await this.record(tx, actor, row, "ASSESSMENT_DRAFT_CREATED");
      return row;
    });
  }

  save(id: number, dto: SaveDraftDto, actor: Actor) {
    return this.prisma.$transaction(async (tx) => {
      const row = await this.detail(id, tx);
      checkRevision(row, dto.revision, "save");
      const target = await this.target(tx, dto);
      if (row.version > 1 && (row.skillId !== target.skillId || row.level !== target.level || row.targetRankId !== target.targetRankId)) {
        throw new ApiError(400, "VALIDATION_FAILED", "A new version must keep its original target.");
      }
      const result = await tx.assessment.updateMany({
        where: { id, status: "DRAFT", revision: dto.revision },
        data: { ...draftFields(dto), ...target, revision: { increment: 1 },
          practical: dto.practical ? dto.practical as unknown as Prisma.InputJsonValue : Prisma.DbNull },
      });
      if (result.count !== 1) conflict();
      await tx.assessmentQuestion.deleteMany({ where: { assessmentId: id } });
      await tx.assessmentQuestion.createMany({ data: questionRows(dto.questions).map((q) => ({ ...q, assessmentId: id })) });
      const saved = await this.detail(id, tx);
      await this.record(tx, actor, saved, "ASSESSMENT_DRAFT_UPDATED");
      return saved;
    });
  }

  revise(id: number, revision: number, actor: Actor) {
    return this.prisma.$transaction(async (tx) => {
      const previous = await this.detail(id, tx);
      checkRevision(previous, revision, "revise");
      const newer = await tx.assessment.findFirst({
        where: { series: previous.series, version: { gt: previous.version } }, select: { id: true },
      });
      if (newer) throw new ApiError(409, "CONFLICT", "A newer version already exists. Open it from history.");
      const { purpose, skillId, level, targetRankId, kind, title, instructions, timeLimitSeconds, passingScore, maxAttemptsPerDay } = previous;
      // Normalize pre-authoring practical documents on the copy only.
      const p = previous.practical as unknown as PracticalContent | null;
      const practical = p ? {
        ...p, description: p.description ?? instructions, maxSourceLength: p.maxSourceLength ?? 20000,
        signature: p.signature ?? p.starterCode.match(/[A-Za-z_$][\w$]*\([^)]*\)/)?.[0] ?? p.functionName + "(input)",
        tests: p.tests.map((test) => ({ ...test, points: test.points ?? 1 })),
      } : null;
      const copy = await tx.assessment.create({
        data: { ...newVersion(previous), authorId: actor.id, purpose, skillId, level, targetRankId,
          kind, title, instructions, timeLimitSeconds, passingScore, maxAttemptsPerDay,
          practical: practical ? practical as unknown as Prisma.InputJsonValue : Prisma.DbNull,
          questions: { create: previous.questions.map((q) => ({
            prompt: q.prompt, options: q.options!, correctOptionIds: q.correctOptionIds!, multiple: q.multiple,
            points: q.points, explanation: q.explanation, difficulty: q.difficulty, sortOrder: q.sortOrder,
          })) } },
        include: detailInclude,
      });
      await this.record(tx, actor, copy, "ASSESSMENT_DRAFT_CREATED");
      return copy;
    }, { isolationLevel: "Serializable" });
  }

  private async inspect(tx: Tx, row: Detail) {
    const errors = publicationErrors(row);
    const current = await tx.assessment.findFirst({
      where: { status: "PUBLISHED", skillId: row.skillId, level: row.level, targetRankId: row.targetRankId },
    });
    if (current && current.series !== row.series) errors.push("This target has a publication. Revise it or archive it first.");
    return { errors, current };
  }

  async validate(id: number) {
    const { errors } = await this.inspect(this.prisma, await this.detail(id));
    return { valid: errors.length === 0, errors };
  }

  private async retire(tx: Tx, row: Assessment, actor: Actor) {
    const changed = await tx.assessment.updateMany({
      where: { id: row.id, status: "PUBLISHED", revision: row.revision },
      data: { status: "ARCHIVED", isActive: false, archivedAt: new Date(), revision: { increment: 1 } },
    });
    if (!changed.count) conflict();
    const archived = await this.detail(row.id, tx);
    await this.record(tx, actor, archived, "ASSESSMENT_ARCHIVED");
    return archived;
  }

  transition(id: number, revision: number, action: "publish" | "archive", actor: Actor) {
    return this.prisma.$transaction(async (tx) => {
      const row = await this.detail(id, tx);
      checkRevision(row, revision, action);
      if (action === "archive") return this.retire(tx, row, actor);
      const { errors, current } = await this.inspect(tx, row);
      if (errors.length) throw new ApiError(400, "VALIDATION_FAILED", "Cannot publish this assessment.", errors);
      if (current) await this.retire(tx, current, actor);
      const changed = await tx.assessment.updateMany({
        where: { id, status: "DRAFT", revision },
        data: { status: "PUBLISHED", isActive: true, publishedAt: new Date(), publisherId: actor.id, revision: { increment: 1 } },
      });
      if (!changed.count) conflict();
      const published = await this.detail(id, tx);
      await this.record(tx, actor, published, "ASSESSMENT_PUBLISHED");
      return published;
    }, { isolationLevel: "Serializable" });
  }
}

import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma, type SkillLevel } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { Paginated } from "../../common/http/envelope.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CodeRunner } from "../assessments/runner/code-runner.js";
import { assessLevelEligibility, type Eligibility } from "./domain/eligibility.js";
import { LEVEL_NAMES, SKILL_LEVELS, levelRank } from "./domain/levels.js";
import type { CreateCategoryDto, CreateSkillDto, UpdateCategoryDto, UpdateLevelRequirementDto, UpdateSkillDto } from "./dto/skills.dto.js";

type Db = Prisma.TransactionClient | PrismaService;

const DAY_MS = 24 * 60 * 60 * 1000;

const SKILL_INCLUDE = {
  category: { select: { code: true, name: true, isActive: true } },
  levels: { orderBy: { level: "asc" } },
  prerequisites: { include: { requiredSkill: { select: { id: true, code: true, name: true } } } },
  assessments: { where: { status: "PUBLISHED", isActive: true }, select: { id: true, level: true, kind: true, title: true, timeLimitSeconds: true, passingScore: true, maxAttemptsPerDay: true } },
} satisfies Prisma.SkillInclude;

type SkillRow = Prisma.SkillGetPayload<{ include: typeof SKILL_INCLUDE }>;

interface Personal {
  levels: Map<number, SkillLevel>;
  pending: Set<string>;
  attempts24h: Map<string, number>;
}

@Injectable()
export class SkillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly runner: CodeRunner,
  ) {}

  // ───────────── Public catalogue ─────────────

  async categories() {
    const rows = await this.prisma.skillCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: { code: true, name: true, description: true, _count: { select: { skills: { where: { isActive: true } } } } },
    });
    return rows.map(({ _count, ...category }) => ({ ...category, skillCount: _count.skills }));
  }

  /** Categories → skills → four levels. With a user: their verified level and per-level eligibility. */
  async tree(userId: string | null) {
    const categories = await this.prisma.skillCategory.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: { skills: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], include: SKILL_INCLUDE } },
    });
    const personal = userId ? await this.loadPersonal(userId) : null;
    return categories.map((category) => ({
      code: category.code,
      name: category.name,
      description: category.description,
      skills: category.skills.map((skill) => this.skillView(skill, personal)),
    }));
  }

  async skill(code: string, userId: string | null) {
    const skill = await this.prisma.skill.findUnique({ where: { code }, include: SKILL_INCLUDE });
    if (!skill || !skill.isActive || !skill.category.isActive) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Skill not found");
    const personal = userId ? await this.loadPersonal(userId) : null;
    return this.skillView(skill, personal);
  }

  // ───────────── Personal progress ─────────────

  async mySkills(userId: string) {
    const [skills, requests] = await Promise.all([
      this.prisma.developerSkill.findMany({
        where: { userId },
        orderBy: { verifiedAt: "desc" },
        select: { level: true, verifiedAt: true, skill: { select: { code: true, name: true, category: { select: { code: true, name: true } } } } },
      }),
      this.prisma.skillVerificationRequest.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          level: true,
          status: true,
          createdAt: true,
          decidedAt: true,
          evidenceUrl: true,
          skill: { select: { code: true, name: true } },
          reviews: { orderBy: { createdAt: "desc" }, take: 1, select: { decision: true, feedback: true, createdAt: true } },
        },
      }),
    ]);
    return {
      verified: skills.map((s) => ({ ...s, levelNumber: levelRank(s.level), levelName: LEVEL_NAMES[s.level] })),
      verificationRequests: requests.map(({ reviews, ...r }) => ({ ...r, latestReview: reviews[0] ?? null })),
    };
  }

  async history(userId: string, page: number, pageSize: number) {
    const where = { userId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.skillProgressEvent.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { id: true, eventType: true, level: true, note: true, createdAt: true, attemptId: true, requestId: true, skill: { select: { code: true, name: true } } },
      }),
      this.prisma.skillProgressEvent.count({ where }),
    ]);
    return new Paginated(
      rows.map((r) => ({ ...r, id: r.id.toString() })),
      { page, pageSize, total },
    );
  }

  /** Server-side gate before an attempt starts (the UI shows the same reasons, but this decides). */
  async eligibility(db: Db, userId: string, skillId: number, level: SkillLevel, assessment: { id: number; maxAttemptsPerDay: number } | null): Promise<Eligibility> {
    const skill = await db.skill.findUniqueOrThrow({
      where: { id: skillId },
      select: { isActive: true, category: { select: { isActive: true } }, prerequisites: { include: { requiredSkill: { select: { id: true, name: true } } } } },
    });
    const owned = await db.developerSkill.findMany({
      where: { userId, skillId: { in: [skillId, ...skill.prerequisites.map((p) => p.requiredSkillId)] } },
      select: { skillId: true, level: true },
    });
    const levelOf = new Map(owned.map((o) => [o.skillId, o.level]));
    const pending = await db.skillVerificationRequest.count({ where: { userId, skillId, level, status: "PENDING_REVIEW" } });
    const attempts = assessment
      ? await db.assessmentAttempt.count({ where: { userId, assessment: { skillId, level }, startedAt: { gte: new Date(Date.now() - DAY_MS) } } })
      : 0;
    return assessLevelEligibility({
      target: level,
      currentLevel: levelOf.get(skillId) ?? null,
      prerequisites: skill.prerequisites.map((p) => ({ skillName: p.requiredSkill.name, requiredLevel: p.requiredLevel, verifiedLevel: levelOf.get(p.requiredSkillId) ?? null })),
      hasPendingReview: pending > 0,
      skillActive: skill.isActive && skill.category.isActive,
      assessmentAvailable: assessment !== null,
      attemptsInLast24h: attempts,
      maxAttemptsPerDay: assessment?.maxAttemptsPerDay ?? 1,
    });
  }

  // ───────────── Administration (ADMIN / SUPER_ADMIN, audited) ─────────────

  async createCategory(actorId: string, dto: CreateCategoryDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const category = await tx.skillCategory.create({
        data: { code: dto.code, name: dto.name, description: dto.description, sortOrder: dto.sortOrder ?? 0, updatedById: actorId },
      });
      await this.audit.record({ actorUserId: actorId, action: "SKILL_CATEGORY_CREATED", entityType: "SkillCategory", entityId: category.code, metadata: { name: category.name }, ipAddress: ip }, tx);
      return category;
    });
  }

  async updateCategory(actorId: string, code: string, dto: UpdateCategoryDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.skillCategory.findUnique({ where: { code } });
      if (!before) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", `Category ${code} not found`);
      const after = await tx.skillCategory.update({ where: { code }, data: { ...dto, updatedById: actorId } });
      await this.audit.record(
        { actorUserId: actorId, action: "SKILL_CATEGORY_UPDATED", entityType: "SkillCategory", entityId: code, metadata: { changed: Object.keys(dto), before: pick(before, Object.keys(dto)), after: pick(after, Object.keys(dto)) } as Prisma.InputJsonValue, ipAddress: ip },
        tx,
      );
      return after;
    });
  }

  async createSkill(actorId: string, dto: CreateSkillDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const category = await tx.skillCategory.findUnique({ where: { code: dto.categoryCode } });
      if (!category) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", `Category ${dto.categoryCode} does not exist`);
      const prerequisites = [];
      for (const p of dto.prerequisites ?? []) {
        const required = await tx.skill.findUnique({ where: { code: p.skillCode } });
        if (!required) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", `Prerequisite skill ${p.skillCode} does not exist`);
        prerequisites.push({ requiredSkillId: required.id, requiredLevel: p.level });
      }
      const skill = await tx.skill.create({
        data: {
          code: dto.code,
          categoryId: category.id,
          name: dto.name,
          description: dto.description,
          learningObjectives: dto.learningObjectives,
          sortOrder: dto.sortOrder ?? 0,
          updatedById: actorId,
          levels: {
            create: SKILL_LEVELS.map((level) => ({
              level,
              description: `Pass the ${LEVEL_NAMES[level]} assessment.`,
              requiresAssessment: true,
              requiresEvidence: levelRank(level) >= 3,
              requiresMentorReview: levelRank(level) >= 2,
              updatedById: actorId,
            })),
          },
          prerequisites: { create: prerequisites },
        },
      });
      await this.audit.record({ actorUserId: actorId, action: "SKILL_CREATED", entityType: "Skill", entityId: skill.code, metadata: { category: category.code, prerequisites: dto.prerequisites ?? [] } as unknown as Prisma.InputJsonValue, ipAddress: ip }, tx);
      return skill;
    });
  }

  async updateSkill(actorId: string, code: string, dto: UpdateSkillDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.skill.findUnique({ where: { code } });
      if (!before) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", `Skill ${code} not found`);
      const { categoryCode, ...rest } = dto;
      const data: Prisma.SkillUpdateInput = { ...rest, updatedBy: { connect: { id: actorId } } };
      if (categoryCode) {
        const category = await tx.skillCategory.findUnique({ where: { code: categoryCode } });
        if (!category) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", `Category ${categoryCode} does not exist`);
        data.category = { connect: { id: category.id } };
      }
      const after = await tx.skill.update({ where: { code }, data });
      await this.audit.record(
        { actorUserId: actorId, action: "SKILL_UPDATED", entityType: "Skill", entityId: code, metadata: { changed: Object.keys(dto), before: pick(before, Object.keys(rest)), after: pick(after, Object.keys(rest)) } as Prisma.InputJsonValue, ipAddress: ip },
        tx,
      );
      return after;
    });
  }

  async updateLevelRequirement(actorId: string, code: string, level: SkillLevel, dto: UpdateLevelRequirementDto, ip: string | null) {
    return this.prisma.$transaction(async (tx) => {
      const skill = await tx.skill.findUnique({ where: { code }, select: { id: true } });
      if (!skill) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", `Skill ${code} not found`);
      const before = await tx.skillLevelRequirement.findUniqueOrThrow({ where: { skillId_level: { skillId: skill.id, level } } });
      const after = await tx.skillLevelRequirement.update({ where: { id: before.id }, data: { ...dto, updatedById: actorId } });
      await this.audit.record(
        { actorUserId: actorId, action: "SKILL_UPDATED", entityType: "SkillLevelRequirement", entityId: `${code}:${level}`, metadata: { before: pick(before, Object.keys(dto)), after: pick(after, Object.keys(dto)) } as Prisma.InputJsonValue, ipAddress: ip },
        tx,
      );
      return after;
    });
  }

  // ───────────── Helpers ─────────────

  private async loadPersonal(userId: string): Promise<Personal> {
    const [owned, pending, attempts] = await Promise.all([
      this.prisma.developerSkill.findMany({ where: { userId }, select: { skillId: true, level: true } }),
      this.prisma.skillVerificationRequest.findMany({ where: { userId, status: "PENDING_REVIEW" }, select: { skillId: true, level: true } }),
      this.prisma.assessmentAttempt.findMany({
        where: { userId, startedAt: { gte: new Date(Date.now() - DAY_MS) } },
        select: { assessment: { select: { skillId: true, level: true } } },
      }),
    ]);
    const attempts24h = new Map<string, number>();
    for (const { assessment } of attempts) {
      const key = `${assessment.skillId}:${assessment.level}`;
      attempts24h.set(key, (attempts24h.get(key) ?? 0) + 1);
    }
    return {
      levels: new Map(owned.map((o) => [o.skillId, o.level])),
      pending: new Set(pending.map((p) => `${p.skillId}:${p.level}`)),
      attempts24h,
    };
  }

  private skillView(skill: SkillRow, personal: Personal | null) {
    const current = personal?.levels.get(skill.id) ?? null;
    return {
      code: skill.code,
      name: skill.name,
      description: skill.description,
      category: { code: skill.category.code, name: skill.category.name },
      learningObjectives: Array.isArray(skill.learningObjectives) ? (skill.learningObjectives as string[]) : [],
      prerequisites: skill.prerequisites.map((p) => ({
        skillCode: p.requiredSkill.code,
        skillName: p.requiredSkill.name,
        level: p.requiredLevel,
        met: personal ? levelRank(personal.levels.get(p.requiredSkill.id) ?? "BEGINNER") >= levelRank(p.requiredLevel) && personal.levels.has(p.requiredSkill.id) : null,
      })),
      myLevel: personal ? (current ? { level: current, number: levelRank(current), name: LEVEL_NAMES[current] } : null) : undefined,
      levels: skill.levels.map((requirement) => {
        const assessment = skill.assessments.find((a) => a.level === requirement.level) ?? null;
        const runnable = assessment !== null && (assessment.kind !== "PRACTICAL_CODE" || this.runner.available);
        const base = {
          level: requirement.level,
          number: levelRank(requirement.level),
          name: LEVEL_NAMES[requirement.level],
          description: requirement.description,
          requiresAssessment: requirement.requiresAssessment,
          requiresEvidence: requirement.requiresEvidence,
          requiresMentorReview: requirement.requiresMentorReview,
          assessment: assessment && runnable ? { id: assessment.id, kind: assessment.kind, title: assessment.title, timeLimitSeconds: assessment.timeLimitSeconds, passingScore: assessment.passingScore } : null,
        };
        if (!personal) return base;
        const eligibility = assessLevelEligibility({
          target: requirement.level,
          currentLevel: current,
          prerequisites: skill.prerequisites.map((p) => ({ skillName: p.requiredSkill.name, requiredLevel: p.requiredLevel, verifiedLevel: personal.levels.get(p.requiredSkill.id) ?? null })),
          hasPendingReview: personal.pending.has(`${skill.id}:${requirement.level}`),
          skillActive: skill.isActive && skill.category.isActive,
          assessmentAvailable: runnable,
          attemptsInLast24h: assessment ? (personal.attempts24h.get(`${skill.id}:${requirement.level}`) ?? 0) : 0,
          maxAttemptsPerDay: assessment?.maxAttemptsPerDay ?? 1,
        });
        const status =
          current && levelRank(current) >= levelRank(requirement.level)
            ? "VERIFIED"
            : personal.pending.has(`${skill.id}:${requirement.level}`)
              ? "IN_REVIEW"
              : eligibility.allowed
                ? "AVAILABLE"
                : "LOCKED";
        return { ...base, status, eligibility };
      }),
    };
  }
}

function pick<T extends object>(row: T, keys: string[]): Record<string, unknown> {
  return Object.fromEntries(keys.filter((k) => k in row).map((k) => [k, (row as Record<string, unknown>)[k]]));
}

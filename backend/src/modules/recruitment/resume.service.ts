import { HttpStatus, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { verificationState, verifiedAt } from "../projects/domain/lifecycle.js";
import { resumeGaps, type CareerFacts, type ResumeContent } from "./domain/evidence.js";
import type { ResumeDto } from "./dto/recruitment.dto.js";

type Db = Prisma.TransactionClient;

/** The CV has two halves: what the player writes, and what the records of CodeArena show. The second cannot be written. */
@Injectable()
export class ResumeService {
  constructor(private readonly prisma: PrismaService) {}

  async view(userId: string) {
    const [{ row, content, facts, missing }, skillOptions] = await Promise.all([
      this.read(this.prisma, userId),
      this.prisma.skill.findMany({ where: { isActive: true }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }], select: { code: true, name: true } }),
    ]);
    return { content, version: row?.version ?? 0, updatedAt: row?.updatedAt ?? null, facts, missing, skillOptions };
  }

  async save(userId: string, dto: ResumeDto) {
    const known = await this.prisma.skill.count({ where: { code: { in: dto.skills }, isActive: true } });
    if (known !== dto.skills.length) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Choose skills from the catalogue");
    if ([...dto.education, ...dto.experience].some((p) => p.to !== null && p.to < p.from)) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "A period cannot end before it begins");
    // Class instances would not be plain JSON.
    const content = JSON.parse(JSON.stringify(dto)) as Prisma.InputJsonObject;
    await this.prisma.resume.upsert({ where: { userId }, create: { userId, content }, update: { content, version: { increment: 1 } } });
    return this.view(userId);
  }

  async read(db: Db, userId: string) {
    // One after another, here and in `facts`: a transaction has one connection, which takes one query at a time.
    const row = await db.resume.findUnique({ where: { userId } });
    const facts = await this.facts(db, userId);
    const content = (row?.content ?? null) as unknown as ResumeContent | null;
    return { row, content, facts, missing: resumeGaps(content, facts) };
  }

  /** Read from the records at this moment. Nothing here is invented or taken from the client. */
  async facts(db: Db, userId: string): Promise<CareerFacts> {
    const profile = await db.developerProfile.findUnique({ where: { userId }, select: { displayName: true, headline: true } });
    const skills = await db.developerSkill.findMany({ where: { userId }, orderBy: { verifiedAt: "asc" }, select: { level: true, verifiedAt: true, skill: { select: { code: true, name: true } } } });
    const attempts = await db.assessmentAttempt.findMany({ where: { userId, passed: true }, orderBy: { score: "desc" }, distinct: ["assessmentId"], select: { score: true, submittedAt: true, startedAt: true, assessment: { select: { title: true, level: true, skill: { select: { code: true } } } } } });
    const completions = await db.practiceCompletion.findMany({ where: { userId }, select: { challenge: { select: { lesson: { select: { track: true } } } } } });
    const projects = await db.project.findMany({
      where: { ownerId: userId, status: "PUBLISHED" },
      orderBy: { createdAt: "asc" },
      select: {
        title: true, shortDescription: true, revision: true,
        skills: { select: { skill: { select: { code: true } } } },
        submissions: { select: { number: true, revision: true, status: true, submittedAt: true, decidedAt: true } },
      },
    });
    const tracks = new Map<NonNullable<(typeof completions)[number]["challenge"]["lesson"]["track"]>, number>();
    for (const { challenge } of completions) if (challenge.lesson.track) tracks.set(challenge.lesson.track, (tracks.get(challenge.lesson.track) ?? 0) + 1);
    return {
      name: profile?.displayName ?? "",
      headline: profile?.headline ?? null,
      skills: skills.map(({ level, verifiedAt: at, skill }) => ({ ...skill, level, verifiedAt: at })),
      certificates: attempts.map((a) => ({ title: a.assessment.title, score: a.score ?? 0, passedAt: a.submittedAt ?? a.startedAt, skill: a.assessment.skill?.code ?? null, level: a.assessment.level })),
      practice: [...tracks].map(([track, completed]) => ({ track, completed })),
      projects: projects
        .filter((p) => verificationState(p.revision, p.submissions) === "VERIFIED")
        .map((p) => ({ title: p.title, about: p.shortDescription, skills: p.skills.map((s) => s.skill.code), verifiedAt: verifiedAt(p.revision, p.submissions)! })),
    };
  }
}

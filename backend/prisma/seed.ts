import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client.js";
import { parseRequirementParams } from "../src/modules/career/domain/requirements.js";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS, validatePracticeContent, XP_BY_DIFFICULTY } from "./seed-data/practice/index.js";
import { RANKS } from "./seed-data/ranks.js";
import { ASSESSMENTS, CATEGORIES, LEVEL_RULES } from "./seed-data/skills.js";
import { TECHNOLOGIES } from "./seed-data/technologies.js";
import { normalizeTechnologyCode } from "../src/modules/projects/domain/validation.js";
import { questionRows, validatePractical, validateQuestion } from "../src/modules/skills/domain/content.js";
import { SKILL_LEVELS } from "../src/modules/skills/domain/levels.js";

/**
 * Idempotent reference-data seed.
 * - Ranks are upserted by code (titles and descriptions follow the seed).
 * - Requirements are inserted only for ranks that have none, so administrator
 *   changes survive re-seeding.
 * Never deletes or resets anything.
 */
async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    let inserted = 0;
    for (const rank of RANKS) {
      const saved = await prisma.developerRank.upsert({
        where: { code: rank.code },
        update: { level: rank.level, title: rank.title, description: rank.description },
        create: { code: rank.code, level: rank.level, title: rank.title, description: rank.description },
      });
      const existing = await prisma.rankRequirement.count({ where: { rankId: saved.id } });
      if (existing > 0 || rank.requirements.length === 0) continue;
      await prisma.rankRequirement.createMany({
        data: rank.requirements.map((r, index) => ({
          rankId: saved.id,
          kind: r.kind,
          params: parseRequirementParams(r.kind, r.params) as Prisma.InputJsonValue,
          description: r.description,
          sortOrder: index,
        })),
      });
      inserted += rank.requirements.length;
    }
    console.log(`Seed complete: ${RANKS.length} ranks, ${inserted} new requirement rows.`);
    await seedSkills(prisma);
    await seedTechnologies(prisma);
    await seedPractice(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

/**
 * Skills catalogue and assessments. Create-only: rows that already exist (matched
 * by code) are never updated, so administrator edits survive re-seeding. All
 * authored content is validated before anything is written.
 */
async function seedSkills(prisma: PrismaClient): Promise<void> {
  for (const assessment of ASSESSMENTS) {
    assessment.questions?.forEach(validateQuestion);
    if (assessment.practical) validatePractical(assessment.practical);
  }

  const created = { categories: 0, skills: 0, assessments: 0 };
  for (const [categoryIndex, category] of CATEGORIES.entries()) {
    let saved = await prisma.skillCategory.findUnique({ where: { code: category.code } });
    if (!saved) {
      saved = await prisma.skillCategory.create({
        data: { code: category.code, name: category.name, description: category.description, sortOrder: categoryIndex },
      });
      created.categories += 1;
    }
    for (const [skillIndex, skill] of category.skills.entries()) {
      if (await prisma.skill.findUnique({ where: { code: skill.code } })) continue;
      await prisma.skill.create({
        data: {
          code: skill.code,
          categoryId: saved.id,
          name: skill.name,
          description: skill.description,
          learningObjectives: skill.objectives,
          sortOrder: skillIndex,
          levels: {
            create: SKILL_LEVELS.map((level) => ({
              level,
              description: LEVEL_RULES[level].description,
              requiresAssessment: true,
              requiresEvidence: LEVEL_RULES[level].requiresEvidence,
              requiresMentorReview: LEVEL_RULES[level].requiresMentorReview,
            })),
          },
        },
      });
      created.skills += 1;
    }
  }

  // Prerequisites after every skill exists (they reference each other by code).
  for (const skill of CATEGORIES.flatMap((c) => c.skills)) {
    for (const prerequisite of skill.prerequisites ?? []) {
      const [owner, required] = await Promise.all([
        prisma.skill.findUniqueOrThrow({ where: { code: skill.code } }),
        prisma.skill.findUniqueOrThrow({ where: { code: prerequisite.skill } }),
      ]);
      await prisma.skillPrerequisite.upsert({
        where: { skillId_requiredSkillId: { skillId: owner.id, requiredSkillId: required.id } },
        update: {},
        create: { skillId: owner.id, requiredSkillId: required.id, requiredLevel: prerequisite.level },
      });
    }
  }

  for (const assessment of ASSESSMENTS) {
    if (await prisma.assessment.findUnique({ where: { code: assessment.code } })) continue;
    const target =
      "rank" in assessment.target
        ? { purpose: "RANK_TECHNICAL" as const, targetRankId: (await prisma.developerRank.findUniqueOrThrow({ where: { code: assessment.target.rank } })).id }
        : {
            purpose: "SKILL_LEVEL" as const,
            skillId: (await prisma.skill.findUniqueOrThrow({ where: { code: assessment.target.skill } })).id,
            level: assessment.target.level,
          };
    if (await prisma.assessment.findFirst({ where: { ...target, status: "PUBLISHED" } })) continue;
    await prisma.$transaction(async (tx) => {
      const draft = await tx.assessment.create({
        data: {
          series: assessment.code,
          code: assessment.code,
          ...target,
          kind: assessment.practical ? "PRACTICAL_CODE" : "MULTIPLE_CHOICE",
          title: assessment.title,
          instructions: assessment.instructions,
          timeLimitSeconds: assessment.timeLimitSeconds,
          passingScore: assessment.passingScore,
          maxAttemptsPerDay: assessment.maxAttemptsPerDay,
          ...(assessment.practical ? { practical: assessment.practical as unknown as Prisma.InputJsonValue } : {}),
          questions: assessment.questions ? { create: questionRows(assessment.questions) } : undefined,
        },
      });
      await tx.assessment.update({
        where: { id: draft.id },
        data: { status: "PUBLISHED", isActive: true, publishedAt: new Date() },
      });
    });
    created.assessments += 1;
  }
  console.log(`Skills seed: ${created.categories} new categories, ${created.skills} new skills, ${created.assessments} new assessments.`);
}

/** Project technology tags (Slice 3.1). Create-only by code: existing rows are never changed. */
async function seedTechnologies(prisma: PrismaClient): Promise<void> {
  let created = 0;
  for (const [index, technology] of TECHNOLOGIES.entries()) {
    if (normalizeTechnologyCode(technology.code) !== technology.code) throw new Error(`Technology code is not normalised: ${technology.code}`);
    if (await prisma.technology.findUnique({ where: { code: technology.code } })) continue;
    await prisma.technology.create({ data: { code: technology.code, name: technology.name, sortOrder: index } });
    created += 1;
  }
  console.log(`Technologies: ${created} new of ${TECHNOLOGIES.length}.`);
}

/**
 * Practice curriculum (HTML, CSS, JavaScript). The seed files are the source of truth for challenge
 * content (there is no authoring UI), so lessons and challenges are upserted by number
 * and code and their prerequisites replaced. Challenges removed from the files are
 * deactivated, never deleted (submissions and completions refer to them). XP already
 * granted is never changed by a new reward value: the ledger keeps what was granted.
 */
async function seedPractice(prisma: PrismaClient): Promise<void> {
  validatePracticeContent();
  await prisma.$transaction(
    async (tx) => {
      const lessonIds = new Map<number, number>();
      for (const lesson of PRACTICE_LESSONS) {
        const data = { track: lesson.track, title: lesson.title, summary: lesson.summary, status: lesson.status, note: lesson.note ?? null, materialUrl: lesson.materialUrl ?? null };
        const saved = await tx.practiceLesson.upsert({ where: { number: lesson.number }, update: data, create: { number: lesson.number, ...data }, select: { id: true } });
        lessonIds.set(lesson.number, saved.id);
      }
      // validatePracticeContent guarantees every lesson and every (earlier) prerequisite exists: the lookups below cannot miss.
      const challengeIds = new Map<string, number>();
      const order = new Map<number, number>();
      for (const challenge of PRACTICE_CHALLENGES) {
        const sortOrder = order.get(challenge.lesson) ?? 0;
        order.set(challenge.lesson, sortOrder + 1);
        const data = {
          lessonId: lessonIds.get(challenge.lesson)!,
          sortOrder,
          title: challenge.title,
          description: challenge.description,
          difficulty: challenge.difficulty,
          learningObjective: challenge.learningObjective,
          instructions: challenge.instructions,
          starterHtml: challenge.starterHtml,
          starterCss: challenge.starterCss,
          starterJs: challenge.starterJs ?? "",
          checks: challenge.checks as unknown as Prisma.InputJsonValue,
          xpReward: XP_BY_DIFFICULTY[challenge.difficulty],
          estimatedMinutes: challenge.estimatedMinutes,
          isActive: true,
        };
        const saved = await tx.practiceChallenge.upsert({ where: { code: challenge.code }, update: data, create: { code: challenge.code, ...data }, select: { id: true } });
        challengeIds.set(challenge.code, saved.id);
        await tx.practiceChallengePrerequisite.deleteMany({ where: { challengeId: saved.id } });
        if (challenge.prerequisites.length > 0) {
          await tx.practiceChallengePrerequisite.createMany({
            data: challenge.prerequisites.map((code) => ({ challengeId: saved.id, requiredChallengeId: challengeIds.get(code)! })),
          });
        }
      }
      const retired = await tx.practiceChallenge.updateMany({ where: { code: { notIn: [...challengeIds.keys()] }, isActive: true }, data: { isActive: false } });
      console.log(`Practice: ${PRACTICE_LESSONS.length} lessons, ${PRACTICE_CHALLENGES.length} active challenges, ${retired.count} retired.`);
    },
    { timeout: 120_000 },
  );
}

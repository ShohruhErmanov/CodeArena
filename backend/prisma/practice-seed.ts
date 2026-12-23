import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client.js";
import { materialContent, PRACTICE_CHALLENGES, PRACTICE_LESSONS, PRACTICE_MATERIALS, validatePracticeContent, XP_BY_DIFFICULTY, type SeedChallenge, type SeedLesson } from "./seed-data/practice/index.js";

/**
 * Upserts practice lessons (by number) and challenges (by code), replaces each challenge's
 * prerequisites and upserts the given study materials (by code). Never deletes a lesson,
 * challenge or material; returns the ids of the challenges written. Callers validate the
 * content first (validatePracticeContent) and decide what to retire.
 */
export async function writePracticeContent(tx: Prisma.TransactionClient, lessons: readonly SeedLesson[], challenges: readonly SeedChallenge[], materials: typeof PRACTICE_MATERIALS): Promise<Map<string, number>> {
  const lessonIds = new Map<number, number>();
  for (const lesson of lessons) {
    const data = {
      track: lesson.track,
      title: lesson.title,
      summary: lesson.summary,
      status: lesson.status,
      note: lesson.note ?? null,
      materialUrl: lesson.materialUrl ?? null,
      // Only lessons that have study content set it, so other rows are written exactly as before.
      ...(lesson.content === undefined ? {} : { content: lesson.content as unknown as Prisma.InputJsonValue }),
    };
    const saved = await tx.practiceLesson.upsert({ where: { number: lesson.number }, update: data, create: { number: lesson.number, ...data }, select: { id: true } });
    lessonIds.set(lesson.number, saved.id);
  }
  // Prerequisites refer to challenges written earlier in this call (validatePracticeContent checks the order).
  const challengeIds = new Map<string, number>();
  const order = new Map<number, number>();
  for (const challenge of challenges) {
    const lessonId = lessonIds.get(challenge.lesson);
    if (lessonId === undefined) throw new Error(`Challenge ${challenge.code}: lesson ${challenge.lesson} is not part of this write`);
    const sortOrder = order.get(challenge.lesson) ?? 0;
    order.set(challenge.lesson, sortOrder + 1);
    const data = {
      lessonId,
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
      ...(challenge.translations === undefined ? {} : { translations: challenge.translations as unknown as Prisma.InputJsonValue }),
    };
    const saved = await tx.practiceChallenge.upsert({ where: { code: challenge.code }, update: data, create: { code: challenge.code, ...data }, select: { id: true } });
    challengeIds.set(challenge.code, saved.id);
    await tx.practiceChallengePrerequisite.deleteMany({ where: { challengeId: saved.id } });
    if (challenge.prerequisites.length > 0) {
      await tx.practiceChallengePrerequisite.createMany({
        data: challenge.prerequisites.map((code) => {
          const required = challengeIds.get(code);
          if (required === undefined) throw new Error(`Challenge ${challenge.code}: prerequisite ${code} is not part of this write`);
          return { challengeId: saved.id, requiredChallengeId: required };
        }),
      });
    }
  }
  for (const { track, materials: list } of materials) {
    for (const [index, material] of list.entries()) {
      const data = { track, kind: material.kind, sortOrder: index, content: materialContent(material) as unknown as Prisma.InputJsonValue };
      await tx.practiceMaterial.upsert({ where: { code: material.code }, update: data, create: { code: material.code, ...data } });
    }
  }
  return challengeIds;
}

/**
 * Writes one backend track only: its lessons, challenges, prerequisites and study materials,
 * upserted by number and code. Rows of the other tracks are not touched, and nothing is
 * deleted: the track's challenges removed from the files are deactivated.
 */
export async function seedPracticeTrack(track: "BACKEND" | "EXPRESS", databaseUrl: string | undefined): Promise<void> {
  validatePracticeContent();
  if (!databaseUrl) throw new Error("DATABASE_URL is not set");
  const lessons = PRACTICE_LESSONS.filter((lesson) => lesson.track === track);
  const numbers = new Set(lessons.map((lesson) => lesson.number));
  const challenges = PRACTICE_CHALLENGES.filter((challenge) => numbers.has(challenge.lesson));
  const materials = PRACTICE_MATERIALS.filter((entry) => entry.track === track);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  try {
    await prisma.$transaction(
      async (tx) => {
        const written = await writePracticeContent(tx, lessons, challenges, materials);
        const retired = await tx.practiceChallenge.updateMany({
          where: { lesson: { track }, code: { notIn: [...written.keys()] }, isActive: true },
          data: { isActive: false },
        });
        const count = materials.reduce((sum, entry) => sum + entry.materials.length, 0);
        console.log(`${track} practice: ${lessons.length} lessons, ${challenges.length} challenges, ${count} materials written, ${retired.count} retired.`);
      },
      { timeout: 120_000 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

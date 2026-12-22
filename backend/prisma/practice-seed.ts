import type { Prisma } from "../src/generated/prisma/client.js";
import { BACKEND_MATERIALS, materialContent, XP_BY_DIFFICULTY, type SeedChallenge, type SeedLesson } from "./seed-data/practice/index.js";

/**
 * Upserts practice lessons (by number) and challenges (by code), replaces each challenge's
 * prerequisites and upserts the backend study materials (by code). Never deletes a lesson,
 * challenge or material; returns the ids of the challenges written. Callers validate the
 * content first (validatePracticeContent) and decide what to retire.
 */
export async function writePracticeContent(tx: Prisma.TransactionClient, lessons: readonly SeedLesson[], challenges: readonly SeedChallenge[]): Promise<Map<string, number>> {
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
  for (const [index, material] of BACKEND_MATERIALS.entries()) {
    const data = { track: "BACKEND" as const, kind: material.kind, sortOrder: index, content: materialContent(material) as unknown as Prisma.InputJsonValue };
    await tx.practiceMaterial.upsert({ where: { code: material.code }, update: data, create: { code: material.code, ...data } });
  }
  return challengeIds;
}

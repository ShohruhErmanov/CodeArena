import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { writePracticeContent } from "../prisma/practice-seed.js";
import { BACKEND_MATERIALS, PRACTICE_CHALLENGES, PRACTICE_LESSONS, validatePracticeContent } from "../prisma/seed-data/practice/index.js";

/**
 * Writes only the backend (Node.js) practice track: its lessons, challenges, prerequisites and
 * study materials, upserted by number and code. Rows of the other tracks are not touched, and
 * nothing is deleted. Run after a build:
 *   node --env-file=.env dist/scripts/seed-backend-practice.js
 */
async function main(): Promise<void> {
  validatePracticeContent();
  const lessons = PRACTICE_LESSONS.filter((lesson) => lesson.track === "BACKEND");
  const numbers = new Set(lessons.map((lesson) => lesson.number));
  const challenges = PRACTICE_CHALLENGES.filter((challenge) => numbers.has(challenge.lesson));
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    await prisma.$transaction(
      async (tx) => {
        const written = await writePracticeContent(tx, lessons, challenges);
        // Backend challenges removed from the files are deactivated, never deleted.
        const retired = await tx.practiceChallenge.updateMany({
          where: { lesson: { track: "BACKEND" }, code: { notIn: [...written.keys()] }, isActive: true },
          data: { isActive: false },
        });
        console.log(`Backend practice: ${lessons.length} lessons, ${challenges.length} challenges, ${BACKEND_MATERIALS.length} materials written, ${retired.count} retired.`);
      },
      { timeout: 120_000 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

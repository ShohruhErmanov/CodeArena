import { seedPracticeTrack } from "../prisma/practice-seed.js";

/**
 * Writes only the Express.js practice track. Run after a build:
 *   node --env-file=.env dist/scripts/seed-express-practice.js
 */
seedPracticeTrack("EXPRESS", process.env.DATABASE_URL).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

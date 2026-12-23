import { seedPracticeTrack } from "../prisma/practice-seed.js";

/**
 * Writes only the backend (Node.js) practice track. Run after a build:
 *   node --env-file=.env dist/scripts/seed-backend-practice.js
 */
seedPracticeTrack("BACKEND", process.env.DATABASE_URL).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

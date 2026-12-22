import type { Catalog, CatalogChallenge, CatalogLesson, ChallengeState, PracticeTrack } from "@/features/practice/api";

/** Track of every seeded lesson number (backend/prisma/seed-data/practice/lessons.ts). */
export function seededTrack(number: number): PracticeTrack | null {
  if (number >= 1 && number <= 5) return "HTML";
  if ((number >= 6 && number <= 11) || (number >= 14 && number <= 21)) return "CSS";
  if (number === 12 || number === 22 || number === 23) return "GIT";
  if (number >= 24 && number <= 41) return "JAVASCRIPT";
  return null;
}

export function challenge(code: string, state: ChallengeState = "AVAILABLE", extra: Partial<CatalogChallenge> = {}): CatalogChallenge {
  return {
    code,
    title: `Title of ${code}`,
    description: `Description of ${code}`,
    difficulty: "BEGINNER",
    xpReward: 10,
    estimatedMinutes: 5,
    state,
    completedAt: state === "COMPLETED" ? "2026-12-18T10:00:00.000Z" : null,
    prerequisites: [],
    ...extra,
  };
}

export function lesson(number: number, challenges: CatalogChallenge[], extra: Partial<CatalogLesson> = {}): CatalogLesson {
  const track = seededTrack(number);
  const active = track !== null && track !== "GIT";
  return {
    number,
    track,
    title: track === null ? null : `Lesson ${number}`,
    summary: `Summary ${number}`,
    status: active ? "ACTIVE" : track === null ? "PLACEHOLDER" : "UNSUPPORTED",
    note: active ? null : "Not available",
    challenges: active ? challenges : [],
    ...extra,
  };
}

/** The shape of the real curriculum: 41 lessons, two available challenges in each active one. */
export function catalogFixture(overrides: Partial<Record<number, CatalogLesson>> = {}, authorAccess = false): Catalog {
  const lessons = Array.from({ length: 41 }, (_, i) => i + 1).map(
    (n) => overrides[n] ?? lesson(n, [challenge(`l${n}-a`), challenge(`l${n}-b`, "LOCKED", { prerequisites: [{ code: `l${n}-a`, title: "A", completed: false }] })]),
  );
  const all = lessons.flatMap((l) => l.challenges);
  return {
    authorAccess,
    progress: {
      total: all.length,
      completed: all.filter((c) => c.state === "COMPLETED").length,
      available: all.filter((c) => c.state === "AVAILABLE").length,
      xpEarned: 0,
      xpAvailable: all.reduce((s, c) => s + c.xpReward, 0),
    },
    lessons,
  };
}

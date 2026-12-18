/**
 * Challenge unlocking. A challenge is available once every prerequisite challenge is
 * completed; prerequisites follow learning dependencies (each lesson's first challenge
 * needs the previous lesson's first one; the other challenges of a lesson need its
 * first one), not "everything before it". Pure functions.
 */

export type ChallengeState = "LOCKED" | "AVAILABLE" | "COMPLETED";

export function challengeState(challengeId: number, prerequisiteIds: readonly number[], completed: ReadonlySet<number>): ChallengeState {
  if (completed.has(challengeId)) return "COMPLETED";
  return prerequisiteIds.every((id) => completed.has(id)) ? "AVAILABLE" : "LOCKED";
}

/** Content authors (administrators) may open locked challenges to test them. */
export function canBypassLocks(role: string): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

/** The XP ledger idempotency key of a practice reward: one per user and challenge. */
export function practiceRewardKey(challengeId: number, userId: string): string {
  return `PRACTICE_CHALLENGE:${challengeId}:${userId}`;
}

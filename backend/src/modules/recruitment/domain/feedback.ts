import { DECISION, REAPPLY_HOURS, SKILL_TRACKS } from "../../../config/recruitment.js";
import type { PracticeTrack } from "../../../generated/prisma/enums.js";
import type { Question } from "../content/types.js";
import type { CareerFacts } from "./evidence.js";

/** Right and asked questions per skill. Which question was wrong is not told: it may be asked again. */
export function bySkill(questions: readonly Question[], points: Readonly<Record<string, number>>) {
  const skills = new Map<string, { right: number; asked: number }>();
  for (const { code, skill } of questions) {
    if (skill === null) continue;
    const entry = skills.get(skill) ?? { right: 0, asked: 0 };
    entry.asked++;
    if ((points[code] ?? 0) === 1) entry.right++;
    skills.set(skill, entry);
  }
  return [...skills].map(([skill, counts]) => ({ skill, ...counts }));
}

/** Skills to work on: half or more of the questions wrong, a weak task, or a required skill without evidence. */
export function weakSkills(answered: ReturnType<typeof bySkill>, tasks: readonly { skill: string; score: number }[], unproven: readonly string[]): string[] {
  return [
    ...new Set([
      ...tasks.filter((t) => t.score < DECISION.weak).map((t) => t.skill),
      ...answered.filter((s) => s.right * 2 <= s.asked).map((s) => s.skill),
      ...unproven,
    ]),
  ];
}

export const tracksFor = (skill: string) => (SKILL_TRACKS[skill] ?? []) as readonly PracticeTrack[];

/** When the same vacancy can be applied for again: null means now. New evidence of a weak skill ends the wait. */
export function reapplyAt(endedAt: Date, weak: readonly string[], facts: CareerFacts, now: Date): Date | null {
  const at = new Date(endedAt.getTime() + REAPPLY_HOURS * 3_600_000);
  if (at <= now) return null;
  const learned = weak.some((skill) => facts.skills.some((s) => s.code === skill && s.verifiedAt > endedAt) || facts.projects.some((p) => p.skills.includes(skill) && p.verifiedAt > endedAt));
  return learned ? null : at;
}

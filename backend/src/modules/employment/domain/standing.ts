import { SPRINT_PAY } from "../../../config/economy.js";
import { NEGOTIATION } from "../../../config/employment.js";
import { LEVELS, type JobLevel } from "../../../config/progression.js";
import type { EmploymentLevel, VacancyKind } from "../../../generated/prisma/enums.js";
import type { Text } from "../../companies/text.js";
import { positionTitle } from "../content/positions.js";
import type { Terms } from "./terms.js";

/** What a contract says today; what it said at the beginning stands in the offer. */
export interface Standing { kind: VacancyKind; level: EmploymentLevel; pay: number; ticketBonus: number }

export const isJobLevel = (level: EmploymentLevel): level is JobLevel => (LEVELS as readonly string[]).includes(level);

/** The level as a job level. Contracts of closed levels cannot come about. */
export function jobLevel(level: EmploymentLevel): JobLevel {
  if (!isJobLevel(level)) throw new Error(`No job has the level ${level}`);
  return level;
}
export const nextLevel = (level: JobLevel): JobLevel | null => LEVELS[LEVELS.indexOf(level) + 1] ?? null;
/** Whether somebody of level `have` may do what asks for `asked`. */
export const reaches = (have: EmploymentLevel, asked: EmploymentLevel): boolean => {
  const at = (level: EmploymentLevel) => (isJobLevel(level) ? LEVELS.indexOf(level) : LEVELS.length);
  return at(have) >= at(asked);
};

const payKey = ({ kind, level }: Pick<Standing, "kind" | "level">) => (kind === "INTERNSHIP" ? "INTERNSHIP" : jobLevel(level));
const down = (value: number) => Math.floor(value / NEGOTIATION.step) * NEGOTIATION.step;

/** The lowest and highest pay of a level at any company. */
export function bandOf(at: Pick<Standing, "kind" | "level">) {
  const { base } = SPRINT_PAY[payKey(at)];
  return { min: Math.ceil((base * (100 - SPRINT_PAY.bandPercent)) / 100), max: Math.floor((base * (100 + SPRINT_PAY.bandPercent)) / 100) };
}

/** Terms after a step up: whoever stood high in the old band stands as high in the new one. */
export function promoted(now: Standing, to: Pick<Standing, "kind" | "level">): Standing {
  const { base, ticket } = SPRINT_PAY[payKey(to)];
  const { min, max } = bandOf(to);
  const same = down((base * now.pay) / SPRINT_PAY[payKey(now)].base);
  return { ...to, pay: Math.min(max, Math.max(min, same)), ticketBonus: ticket };
}

/** Terms after a raise. The pay stays as it is at the top of the band. */
export const raised = (now: Standing, percent: number): Standing => ({ ...now, pay: Math.max(now.pay, Math.min(bandOf(now).max, down((now.pay * (100 + percent)) / 100))) });

/** What a contract said at a moment, from the events that changed it, newest first; null before the first of them. */
export function standingAt(events: readonly { after: unknown; createdAt: Date }[], at: Date | null): Standing | null {
  return (events.find((e) => e.after !== null && (at === null || e.createdAt <= at))?.after ?? null) as Standing | null;
}

/** The title of the position: as it was advertised, or after a step up by its level. */
export const titleOf = (terms: Pick<Terms, "title" | "role" | "kind" | "level">, now: Pick<Standing, "kind" | "level">): Text =>
  terms.kind === now.kind && terms.level === now.level ? terms.title : positionTitle(terms.role, jobLevel(now.level));

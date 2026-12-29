import { PAYROLL } from "../../../config/economy.js";
import { SPRINT_TICKETS } from "../../../config/employment.js";
import { PROMOTION, RAISE, REVIEW_RULES_VERSION, TAKEN_ON, type CriterionCode, type JobLevel } from "../../../config/progression.js";
import type { ContractState } from "../../../generated/prisma/enums.js";
import { jobLevel, nextLevel, promoted, raised, reaches, type Standing } from "./standing.js";

export interface Accepted {
  level: JobLevel;
  /** Pull requests until it was accepted. */
  submissions: number;
}

/** What the records show of somebody at the moment of a review. Lists are newest first. */
export interface WorkRecord {
  standing: Standing;
  state: ContractState;
  /** Accepted tickets at every company. */
  accepted: readonly Accepted[];
  /** Of this contract, since its pay was last agreed. */
  sinceAgreed: readonly Accepted[];
  /** Skills with a verified level or a passed test of at least that level. */
  skills: Readonly<Record<"BEGINNER" | "INTERMEDIATE", number>>;
  /** The technical test of the CodeArena rank Junior is passed. */
  juniorTest: boolean;
}

export interface Criterion { code: CriterionCode; current: number; needed: number; met: boolean }
export interface Step { type: "TAKEN_ON" | "PROMOTED"; level: JobLevel; criteria: Criterion[]; met: boolean }
export interface Raise { criteria: Criterion[]; percent: number; /** The band ends here: nothing can be added. */ top: boolean }
export interface Evaluation {
  ruleVersion: number;
  /** The next step up; null when no higher level is open. */
  step: Step | null;
  /** Null for an internship, whose pay is fixed. */
  raise: Raise | null;
  /** What a review would decide now. */
  change: { type: "TAKEN_ON" | "PROMOTED" | "RAISED"; after: Standing } | null;
}

export const isClean = ({ submissions }: Pick<Accepted, "submissions">): boolean => submissions <= PAYROLL.roundsOfChanges + 1;
/** Share of tickets accepted after no more than one round of changes, percent. */
export const qualityOf = (tickets: readonly Accepted[]): number => (tickets.length === 0 ? 0 : Math.floor((100 * tickets.filter(isClean).length) / tickets.length));

const need = (code: CriterionCode, current: number, needed: number): Criterion => ({ code, current, needed, met: current >= needed });
const allMet = (criteria: readonly Criterion[]) => criteria.every((c) => c.met);

/** The records alone decide: no dice, no opinion. The same records give the same answer. */
export function evaluate(record: WorkRecord): Evaluation {
  const { standing, state, accepted, sinceAgreed, skills, juniorTest } = record;
  const over = need("PROBATION", state === "ACTIVE" ? 1 : 0, 1);
  const step = nextStep();
  const raise = standing.kind === "INTERNSHIP" ? null : raiseNow();
  const change: Evaluation["change"] =
    step?.met ? { type: step.type, after: promoted(standing, { kind: "JOB", level: step.level }) }
    : raise && raise.percent > 0 ? { type: "RAISED", after: raised(standing, raise.percent) }
    : null;
  return { ruleVersion: REVIEW_RULES_VERSION, step, raise, change };

  function nextStep(): Step | null {
    const level = jobLevel(standing.level);
    if (standing.kind === "INTERNSHIP") {
      const criteria = [over, need("QUALITY", qualityOf(accepted.slice(0, SPRINT_TICKETS)), TAKEN_ON.quality)];
      return { type: "TAKEN_ON", level, criteria, met: allMet(criteria) };
    }
    const next = nextLevel(level);
    if (next === null || next === "JUNIOR") return null;
    const rule = PROMOTION[next];
    const criteria = [
      over,
      need("TICKETS", accepted.length, rule.tickets),
      ...(rule.ofLevelBefore > 0 ? [need("LEVEL_TICKETS", accepted.filter((t) => reaches(t.level, level)).length, rule.ofLevelBefore)] : []),
      need("QUALITY", qualityOf(accepted.slice(0, rule.tickets)), rule.quality),
      need("SKILLS", skills[rule.skillLevel], rule.skills),
      ...(rule.juniorTest ? [need("JUNIOR_TEST", juniorTest ? 1 : 0, 1)] : []),
    ];
    return { type: "PROMOTED", level: next, criteria, met: allMet(criteria) };
  }

  function raiseNow(): Raise {
    const quality = qualityOf(sinceAgreed);
    const criteria = [over, need("TICKETS", sinceAgreed.length, RAISE.sprints * SPRINT_TICKETS), need("QUALITY", quality, RAISE.steps.at(-1)!.quality)];
    const percent = allMet(criteria) ? RAISE.steps.find((s) => quality >= s.quality)!.percent : 0;
    const top = raised(standing, RAISE.steps[0].percent).pay === standing.pay;
    return { criteria, percent: top ? 0 : percent, top };
  }
}

import { NEGOTIATION, type ArgumentCode } from "../../../config/employment.js";
import type { Proof } from "../../recruitment/domain/evidence.js";

export interface Argument { code: ArgumentCode; shown: boolean }

/** What speaks for more pay. Only records count; saying that one needs the money is no argument. */
export function argumentsFor(total: number, skills: readonly { proof: Proof | null }[], approvedProjects: number): Argument[] {
  const shown: Record<ArgumentCode, boolean> = {
    RESULT: total >= NEGOTIATION.result,
    SKILLS: skills.length > 0 && skills.every((s) => s.proof === "VERIFIED"),
    PROJECT: approvedProjects > 0,
  };
  return NEGOTIATION.arguments.map((code) => ({ code, shown: shown[code] }));
}

const down = (value: number) => Math.floor(value / NEGOTIATION.step) * NEGOTIATION.step;

/** The most the arguments carry inside the band. */
export function carried(min: number, max: number, args: readonly Argument[]): number {
  const shown = args.filter((a) => a.shown).length;
  return shown === args.length ? max : Math.max(min, down(min + ((max - min) * shown) / args.length));
}

/** A figure one can ask for at all: above the present pay, inside the band. */
export const canAsk = (asked: number, min: number, max: number): boolean => Number.isInteger(asked) && asked > min && asked <= max && (asked % NEGOTIATION.step === 0 || asked === max);

/** The company's only answer. It is never less than the pay already offered. */
export function answerTo(asked: number, min: number, max: number, args: readonly Argument[]): number {
  const most = carried(min, max, args);
  return asked <= most ? asked : Math.max(min, down(min + (most - min) / 2));
}

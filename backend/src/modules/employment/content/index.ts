import type { Question } from "../../recruitment/content/types.js";
import { TOOLS_QUESTIONS, WORKFLOW_QUESTIONS } from "./common.js";
import { ISHNAVIS } from "./ishnavis.js";
import { KARVONSOY } from "./karvonsoy.js";
import { TANGACHI } from "./tangachi.js";
import type { CompanyDay } from "./types.js";

/** By the company's code. Content of the server like the questions of the selection, because it holds answers. */
export const DAYS: Readonly<Record<string, CompanyDay>> = { karvonsoy: KARVONSOY, ishnavis: ISHNAVIS, tangachi: TANGACHI };

export function dayOf(companyCode: string): CompanyDay {
  const day = DAYS[companyCode];
  if (!day) throw new Error(`No first working day is written for ${companyCode}`);
  return day;
}

/** What a step asks before it counts. */
export function questionsOf(step: string, day: CompanyDay): readonly Question[] {
  if (step === "company-rules") return day.rules;
  if (step === "tools") return TOOLS_QUESTIONS;
  if (step === "documentation") return day.documentationQuestions;
  return step === "workflow" ? WORKFLOW_QUESTIONS : [];
}

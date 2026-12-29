import type { Locale, TFunction, TKey } from "@/i18n";
import type { Message, MissionCode } from "./api";

export const missionTitle = (t: TFunction, code: string): string => t(`career.missions.${code as MissionCode}.title`);

const KNOWN = ["WELCOME", "TUTORIAL_REWARD", "APPLICATION_SENT", "APPLICATION_SHORTLISTED", "APPLICATION_OFFER", "APPLICATION_REJECTED", "OFFER_EXPIRED", "EMPLOYMENT_STARTED", "ONBOARDING_COMPLETED", "EMPLOYMENT_ENDED", "SPRINT_CLOSED", "PROBATION_PASSED", "SALARY_PAID", "REVIEW_DONE", "TAKEN_ON", "PROMOTED", "PAY_RAISED", "COMPANY_CHANGED"];

/** A message in the reader's language. A type this version does not know says so instead of showing codes. */
export function messageText(t: TFunction, number: (value: number) => string, locale: Locale, { type, params }: Message): { title: string; text: string } {
  const known = KNOWN.includes(type) ? type : "OTHER";
  const said = (value: Message["params"][string] | undefined) => (typeof value === "object" ? value[locale] : String(value ?? ""));
  const values = { mission: params.mission === undefined ? "" : missionTitle(t, String(params.mission)), amount: number(Number(params.amount ?? 0)), company: said(params.company), vacancy: said(params.vacancy), number: said(params.number), completed: said(params.completed), planned: said(params.planned) };
  const say = (field: "title" | "text") => t(`career.messages.types.${known}.${field}` as TKey, values);
  return { title: say("title"), text: say("text") };
}

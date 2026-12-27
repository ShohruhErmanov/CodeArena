import type { TFunction, TKey } from "@/i18n";
import type { Message, MissionCode } from "./api";

export const missionTitle = (t: TFunction, code: string): string => t(`career.missions.${code as MissionCode}.title`);

/** A message in the reader's language. A type this version does not know says so instead of showing codes. */
export function messageText(t: TFunction, number: (value: number) => string, { type, params }: Message): { title: string; text: string } {
  const known = type === "WELCOME" || type === "TUTORIAL_REWARD" ? type : "OTHER";
  const values = { mission: params.mission === undefined ? "" : missionTitle(t, String(params.mission)), amount: number(Number(params.amount ?? 0)) };
  const say = (field: "title" | "text") => t(`career.messages.types.${known}.${field}` as TKey, values);
  return { title: say("title"), text: say("text") };
}

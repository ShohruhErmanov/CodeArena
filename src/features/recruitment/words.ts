import type { TFunction } from "@/i18n";
import { skillName } from "@/i18n/content";

/** Names of skills that come as codes only; a skill the texts do not know keeps its code. */
export const skillOf = (t: TFunction, code: string) => skillName(t, { code, name: code });

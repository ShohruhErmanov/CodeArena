import type { TFunction, TKey } from "./index";
import { content as contentMessages } from "./messages/content";

/**
 * Translations for catalogue content the API sends in English. Each helper looks the
 * item up by its stable code and falls back to the server's text when there is no
 * entry (content created after this catalogue was written).
 */
function lookup(t: TFunction, key: string, fallback: string, params?: Record<string, string | number>): string {
  const value = t(key as TKey, params);
  return value === key ? fallback : value;
}

export const rankTitle = (t: TFunction, rank: { code: string; title: string }) => lookup(t, `content.ranks.${rank.code}.title`, rank.title);

export const rankDescription = (t: TFunction, rank: { code: string; description?: string | null }) =>
  lookup(t, `content.ranks.${rank.code}.description`, rank.description ?? "");

export const levelName = (t: TFunction, level: string, fallback = level) => lookup(t, `content.levels.${level}`, fallback);

export const skillName = (t: TFunction, skill: { code: string; name: string }) => lookup(t, `content.skills.${skill.code}.name`, skill.name);

export const skillDescription = (t: TFunction, skill: { code: string; description: string }) =>
  lookup(t, `content.skills.${skill.code}.description`, skill.description);

export const categoryName = (t: TFunction, category: { code: string; name: string }) => lookup(t, `content.categories.${category.code}.name`, category.name);

export const categoryDescription = (t: TFunction, category: { code: string; description: string }) =>
  lookup(t, `content.categories.${category.code}.description`, category.description);

export const skillObjectives = (t: TFunction, code: string, fallback: readonly string[]) =>
  fallback.map((objective, index) => lookup(t, `content.objectives.${code}.o${index + 1}`, objective));

export const levelRule = (t: TFunction, level: string, fallback: string) => lookup(t, `content.levelRules.${level}`, fallback);

const LEVEL_BY_NUMBER = ["", "BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const;

/**
 * A promotion requirement rendered from its kind and parameters, so the numbers always
 * match the rule the server checks. Unknown kinds keep the server's description.
 */
export function requirementText(t: TFunction, requirement: { kind: string; params?: unknown; description: string }): string {
  if (requirement.params === undefined) return requirement.description;
  const params = (typeof requirement.params === "object" && requirement.params !== null ? requirement.params : {}) as Record<string, unknown>;
  const num = (name: string) => (typeof params[name] === "number" ? (params[name] as number) : 0);
  switch (requirement.kind) {
    case "MIN_XP":
    case "MIN_REP":
      return lookup(t, `content.requirements.${requirement.kind}`, requirement.description, { value: num("value") });
    case "VERIFIED_SKILLS": {
      const level = LEVEL_BY_NUMBER[num("minLevel")] ?? "";
      return lookup(t, "content.requirements.VERIFIED_SKILLS", requirement.description, { count: num("count"), level: level ? levelName(t, level) : "" });
    }
    case "VERIFIED_PROJECTS":
      return lookup(t, "content.requirements.VERIFIED_PROJECTS", requirement.description, { count: num("count") });
    case "MIN_AVERAGE_CODE_QUALITY":
      return lookup(t, "content.requirements.MIN_AVERAGE_CODE_QUALITY", requirement.description, { score: num("score") });
    case "ACTIVE_WEEKS":
      return lookup(t, "content.requirements.ACTIVE_WEEKS", requirement.description, { count: num("weeks") });
    case "TECHNICAL_ASSESSMENT":
    case "MENTOR_APPROVAL":
      return lookup(t, `content.requirements.${requirement.kind}`, requirement.description);
    default:
      return requirement.description;
  }
}

const LEVEL_WORDS: Record<string, string> = { Beginner: "BEGINNER", Intermediate: "INTERMEDIATE", Advanced: "ADVANCED", Expert: "EXPERT" };

/**
 * Seeded assessment titles follow fixed patterns ("HTML & CSS: Beginner assessment",
 * "Junior Developer technical assessment"); those are translated. Titles an author wrote
 * by hand are shown as written.
 */
export function assessmentTitle(t: TFunction, title: string, context: { skill?: { code: string; name: string } | null; rank?: { code: string; title: string } | null } = {}): string {
  const skillMatch = /^(.+): (Beginner|Intermediate|Advanced|Expert) (assessment|practical)$/.exec(title);
  if (skillMatch) {
    const [, name = "", word = "", kind] = skillMatch;
    const skill = context.skill && context.skill.name === name ? skillName(t, context.skill) : name;
    const level = levelName(t, LEVEL_WORDS[word] ?? word, word);
    return t(kind === "practical" ? "skills.practicalTitle" : "skills.assessmentTitle", { skill, level });
  }
  const rankMatch = /^(.+) technical assessment$/.exec(title);
  if (rankMatch && context.rank && context.rank.title === rankMatch[1]) return t("skills.rankAssessmentTitle", { rank: rankTitle(t, context.rank) });
  return title;
}

/** The notes the server writes into the skill history, in fixed words; a mentor's are shown as written. */
export function progressNote(t: TFunction, event: { eventType: string; note: string | null; skill?: { code: string; name: string } | null }): string {
  const note = event.note ?? "";
  if (event.eventType === "VERIFICATION_REJECTED") return note;
  if (note === "Approved by mentor review") return t("skills.history.note.approved");
  const title = (english: string) => assessmentTitle(t, english, { skill: event.skill });
  const scored = /^(.+): (\d+)%$/.exec(note);
  if (scored) return `${title(scored[1]!)}: ${scored[2]}%`;
  const verified = /^Verified by passing (.+)$/.exec(note);
  if (verified) return t("skills.history.note.verified", { title: title(verified[1]!) });
  const sent = /^Submitted (.+) for mentor review$/.exec(note);
  return sent ? t("skills.history.note.submitted", { title: title(sent[1]!) }) : note;
}

/** Why a level is locked, from the reason code and its parameters. */
export function eligibilityReason(t: TFunction, reason: { code: string; message: string; params?: Record<string, string | number> }): string {
  const params = reason.params ?? {};
  const level = typeof params.level === "string" ? levelName(t, params.level) : "";
  return lookup(t, `skills.reasons.${reason.code}`, reason.message, { ...params, level });
}

const RUNNER_MESSAGES: Record<string, string> = {
  "Time limit exceeded": "timeLimit",
  "The runner produced no result": "noResult",
  "Malformed runner result": "malformed",
  "Output limit exceeded": "outputLimit",
  "Memory, process or time limit exceeded": "resources",
  "The code runner is unavailable": "unavailable",
};

/** The code runner's fixed messages; anything else (compiler output, thrown errors) is the program's own text. */
export function runnerMessage(t: TFunction, message: string): string {
  const key = RUNNER_MESSAGES[message];
  return key ? t(`skills.attempt.runner.${key}` as TKey) : message;
}

/**
 * Some API responses carry only a rank's English title (no code). Find the code through
 * the English catalogue so the title can still be translated.
 */
export function rankTitleFromName(t: TFunction, title: string): string {
  const code = Object.entries(contentMessages.en.ranks).find(([, rank]) => rank.title === title)?.[0];
  return code ? rankTitle(t, { code, title }) : title;
}

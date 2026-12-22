import type { ChallengeText, PracticeTranslation } from "../i18n/types.js";
import type { SeedChallenge, SeedLesson } from "../types.js";
import { BACKEND_CHALLENGES_1 } from "./challenges-1.js";
import { BACKEND_CHALLENGES_2 } from "./challenges-2.js";
import { BACKEND_CHALLENGES_3 } from "./challenges-3.js";
import { BACKEND_LESSONS_1 } from "./lessons-1.js";
import { BACKEND_LESSONS_2 } from "./lessons-2.js";
import { BACKEND_LESSONS_3 } from "./lessons-3.js";
import type { MaterialSource } from "./materials.js";
import { LOCALES, type BackendChallengeSource, type BackendLessonSource, type ChallengeKind, type ContentLocale, type L } from "./types.js";

export { BACKEND_MATERIALS } from "./materials.js";
export type { ChallengeKind, ContentLocale } from "./types.js";

export const BACKEND_LESSON_SOURCES: BackendLessonSource[] = [...BACKEND_LESSONS_1, ...BACKEND_LESSONS_2, ...BACKEND_LESSONS_3];
export const BACKEND_CHALLENGE_SOURCES: BackendChallengeSource[] = [...BACKEND_CHALLENGES_1, ...BACKEND_CHALLENGES_2, ...BACKEND_CHALLENGES_3];

/** A lesson's study text in one language, as stored in practice_lessons.content[locale]. */
export interface LessonContent {
  objectives: string[];
  sections: Array<{ heading: string; body: string; code?: string }>;
  examples: Array<{ title: string; body: string; code: string; output?: string }>;
  recap: string[];
}
export type LocalizedLessonContent = Record<ContentLocale, LessonContent>;

/** practice_challenges.translations: the challenge kind and its uz/ru text (English lives in the columns). */
export interface ChallengeTranslations {
  kind: ChallengeKind;
  uz: ChallengeText;
  ru: ChallengeText;
}

/** practice_materials.content: one material in every language. */
export type MaterialContent = Record<ContentLocale, { title: string; intro: string; sections: Array<{ heading: string; items: string[] }> }>;

function lessonContent(source: BackendLessonSource, locale: ContentLocale): LessonContent {
  return {
    objectives: source.objectives.map((o) => o[locale]),
    sections: source.sections.map((s) => ({ heading: s.heading[locale], body: s.body[locale], ...(s.code === undefined ? {} : { code: s.code }) })),
    examples: source.examples.map((e) => ({ title: e.title[locale], body: e.body[locale], code: e.code, ...(e.output === undefined ? {} : { output: e.output }) })),
    recap: source.recap.map((r) => r[locale]),
  };
}

const perLocale = <T>(make: (locale: ContentLocale) => T): Record<ContentLocale, T> =>
  Object.fromEntries(LOCALES.map((locale) => [locale, make(locale)])) as Record<ContentLocale, T>;

function challengeText(source: BackendChallengeSource, locale: "uz" | "ru"): ChallengeText {
  return {
    title: source.title[locale],
    description: source.description[locale],
    learningObjective: source.learningObjective[locale],
    instructions: source.instructions[locale],
    checks: Object.fromEntries(source.checks.map((c) => [c.check.id, c[locale]])),
  };
}

/**
 * Unlock order: challenges of a lesson open one after another, and the first challenge of a
 * lesson needs every challenge of the lesson before it. Lesson 62 opens without any frontend
 * work: the backend track stands on its own.
 */
function prerequisites(): Map<string, string[]> {
  const result = new Map<string, string[]>();
  let previousLesson: string[] = [];
  for (const lesson of BACKEND_LESSON_SOURCES) {
    const codes = BACKEND_CHALLENGE_SOURCES.filter((c) => c.lesson === lesson.number).map((c) => c.code);
    codes.forEach((code, index) => result.set(code, index === 0 ? previousLesson : [codes[index - 1] as string]));
    previousLesson = codes;
  }
  return result;
}

const PREREQUISITES = prerequisites();

export const BACKEND_LESSONS: SeedLesson[] = BACKEND_LESSON_SOURCES.map((source) => ({
  number: source.number,
  track: "BACKEND",
  title: source.title.en,
  summary: source.summary.en,
  status: "ACTIVE",
  content: perLocale((locale) => lessonContent(source, locale)),
}));

export const BACKEND_CHALLENGES: SeedChallenge[] = BACKEND_CHALLENGE_SOURCES.map((source) => ({
  code: source.code,
  lesson: source.lesson,
  title: source.title.en,
  description: source.description.en,
  difficulty: source.difficulty,
  learningObjective: source.learningObjective.en,
  instructions: source.instructions.en,
  starterHtml: "",
  starterCss: "",
  ...(source.starterJs === undefined ? {} : { starterJs: source.starterJs }),
  checks: source.checks.map((c) => c.check),
  estimatedMinutes: source.estimatedMinutes,
  prerequisites: PREREQUISITES.get(source.code) ?? [],
  translations: { kind: source.kind, uz: challengeText(source, "uz"), ru: challengeText(source, "ru") },
}));

function translation(locale: "uz" | "ru"): PracticeTranslation {
  return {
    lessons: Object.fromEntries(BACKEND_LESSON_SOURCES.map((l) => [l.number, { title: l.title[locale], summary: l.summary[locale] }])),
    challenges: Object.fromEntries(BACKEND_CHALLENGE_SOURCES.map((c) => [c.code, challengeText(c, locale)])),
  };
}

/** uz/ru texts in the shape of the other tracks' translation maps (applied by practice-i18n.ts). */
export const PRACTICE_BACKEND_UZ = translation("uz");
export const PRACTICE_BACKEND_RU = translation("ru");

export const materialContent = (source: MaterialSource): MaterialContent =>
  perLocale((locale) => ({
    title: source.title[locale],
    intro: source.intro[locale],
    sections: source.sections.map((s) => ({ heading: s.heading[locale], items: s.items.map((item: L) => item[locale]) })),
  }));

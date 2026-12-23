import type { ChallengeText, PracticeTranslation } from "../i18n/types.js";
import type { SeedChallenge, SeedLesson } from "../types.js";
import type { ChecklistCheck, MaterialSource } from "./materials.js";
import { LOCALES, type BackendChallengeSource, type BackendLessonSource, type ChallengeKind, type ContentLocale, type L } from "./types.js";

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
export type MaterialContent = Record<ContentLocale, { title: string; intro: string; sections: Array<{ heading: string; items: string[]; checks?: ChecklistCheck[] }> }>;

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
 * lesson needs every challenge of the lesson before it. A track's first lesson opens without
 * any other work: each backend track stands on its own.
 */
function prerequisites(lessons: readonly BackendLessonSource[], challenges: readonly BackendChallengeSource[]): Map<string, string[]> {
  const result = new Map<string, string[]>();
  let previousLesson: string[] = [];
  for (const lesson of lessons) {
    const codes = challenges.filter((c) => c.lesson === lesson.number).map((c) => c.code);
    codes.forEach((code, index) => result.set(code, index === 0 ? previousLesson : [codes[index - 1] as string]));
    previousLesson = codes;
  }
  return result;
}

/** Seed rows and uz/ru translation maps of one track, from its three-language sources. */
export function buildTrack(track: "BACKEND" | "EXPRESS", lessonSources: readonly BackendLessonSource[], challengeSources: readonly BackendChallengeSource[]) {
  const required = prerequisites(lessonSources, challengeSources);

  const lessons: SeedLesson[] = lessonSources.map((source) => ({
    number: source.number,
    track,
    title: source.title.en,
    summary: source.summary.en,
    status: "ACTIVE",
    content: perLocale((locale) => lessonContent(source, locale)),
  }));

  const challenges: SeedChallenge[] = challengeSources.map((source) => ({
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
    prerequisites: required.get(source.code) ?? [],
    translations: { kind: source.kind, uz: challengeText(source, "uz"), ru: challengeText(source, "ru") },
  }));

  const translation = (locale: "uz" | "ru"): PracticeTranslation => ({
    lessons: Object.fromEntries(lessonSources.map((l) => [l.number, { title: l.title[locale], summary: l.summary[locale] }])),
    challenges: Object.fromEntries(challengeSources.map((c) => [c.code, challengeText(c, locale)])),
  });

  return { lessons, challenges, uz: translation("uz"), ru: translation("ru") };
}

export const materialContent = (source: MaterialSource): MaterialContent =>
  perLocale((locale) => ({
    title: source.title[locale],
    intro: source.intro[locale],
    sections: source.sections.map((s) => ({ heading: s.heading[locale], items: s.items.map((item: L) => item[locale]), ...(s.checks === undefined ? {} : { checks: s.checks }) })),
  }));

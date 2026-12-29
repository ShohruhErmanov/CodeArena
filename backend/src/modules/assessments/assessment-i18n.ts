import { ASSESSMENTS_RU } from "../../../prisma/seed-data/assessment-i18n/ru.js";
import type { AssessmentTranslation } from "../../../prisma/seed-data/assessment-i18n/types.js";
import { ASSESSMENTS_UZ } from "../../../prisma/seed-data/assessment-i18n/uz.js";
import { ASSESSMENTS } from "../../../prisma/seed-data/skills.js";
import type { Locale } from "../../common/i18n/locale.js";

/**
 * Presentation-only localization of the skill assessments, as in practice-i18n.ts. The database, scoring and what an attempt
 * records stay in English. A text is found by its English words, not by its code: whatever an administrator writes or
 * changes has no translation and is shown as written, never beside a translation of something else.
 */
interface Texts {
  /** Titles, instructions and descriptions. */
  plain: Map<string, string>;
  /** Prompt → its translation and those of its options. */
  questions: Map<string, { prompt: string; options: Map<string, string> }>;
}

function read({ instructions, assessments }: AssessmentTranslation): Texts {
  const plain = new Map(Object.entries(instructions));
  const questions: Texts["questions"] = new Map();
  for (const source of ASSESSMENTS) {
    const text = assessments[source.code];
    if (!text) continue;
    if (text.title) plain.set(source.title, text.title);
    if (text.instructions) plain.set(source.instructions, text.instructions);
    if (text.description && source.practical?.description) plain.set(source.practical.description, text.description);
    source.questions?.forEach((question, i) => {
      const [prompt, ...options] = text.questions?.[i] ?? [];
      if (prompt) questions.set(question.prompt, { prompt, options: new Map(question.options.map((o, j) => [o.text, options[j] ?? o.text])) });
    });
  }
  return { plain, questions };
}

const TEXTS: Record<Exclude<Locale, "en">, Texts> = { uz: read(ASSESSMENTS_UZ), ru: read(ASSESSMENTS_RU) };

/** A title, instructions or a description. */
export const assessmentText = (locale: Locale, english: string): string => (locale === "en" ? english : (TEXTS[locale].plain.get(english) ?? english));

export const assessmentPrompt = (locale: Locale, english: string): string => (locale === "en" ? english : (TEXTS[locale].questions.get(english)?.prompt ?? english));

/** A question as the candidate sees it. Ids stay, so answers mean the same in every language. */
export function assessmentQuestion<Q extends { prompt: string; options: { id: string; text: string }[] }>(locale: Locale, question: Q): Q {
  const text = locale === "en" ? undefined : TEXTS[locale].questions.get(question.prompt);
  // One changed option, and the whole question stays in English.
  if (!text || question.options.some((o) => !text.options.has(o.text))) return question;
  return { ...question, prompt: text.prompt, options: question.options.map((o) => ({ ...o, text: text.options.get(o.text)! })) };
}

type Titled = { assessment: { title: string } };
const titled = <A extends { title: string }>(locale: Locale, assessment: A): A => ({ ...assessment, title: assessmentText(locale, assessment.title) });

/** One attempt as its owner sees it, before and after scoring. */
export function attemptIn<
  A extends { assessment: { title: string; instructions: string }; questions: { prompt: string; options: { id: string; text: string }[] }[]; practical: { description?: string } | null },
>(locale: Locale, attempt: A): A {
  const { assessment, questions, practical } = attempt;
  return {
    ...attempt,
    assessment: { ...titled(locale, assessment), instructions: assessmentText(locale, assessment.instructions) },
    questions: questions.map((q) => assessmentQuestion(locale, q)),
    practical: practical?.description ? { ...practical, description: assessmentText(locale, practical.description) } : practical,
  };
}

/** A row of the attempt history. */
export const attemptRowIn = <R extends Titled>(locale: Locale, row: R): R => ({ ...row, assessment: titled(locale, row.assessment) });

/** A skill with its levels. */
export const skillIn = <S extends { levels: { assessment: { title: string } | null }[] }>(locale: Locale, skill: S): S => ({
  ...skill,
  levels: skill.levels.map((level) => (level.assessment ? { ...level, assessment: titled(locale, level.assessment) } : level)),
});

/** A verification request as the mentor sees it. */
export const reviewIn = <R extends { attempt: { assessment: { title: string; questions: { prompt: string }[] } } | null }>(locale: Locale, review: R): R =>
  review.attempt
    ? {
        ...review,
        attempt: {
          ...review.attempt,
          assessment: { ...titled(locale, review.attempt.assessment), questions: review.attempt.assessment.questions.map((q) => ({ ...q, prompt: assessmentPrompt(locale, q.prompt) })) },
        },
      }
    : review;

/** The titles among the certificates of a CV. */
export const certificatesIn = <F extends { certificates: { title: string }[] }>(locale: Locale, facts: F): F => ({ ...facts, certificates: facts.certificates.map((c) => titled(locale, c)) });

/** The title inside a note the server wrote; the page words the rest. What a mentor wrote stays as written. */
export function progressNoteIn<E extends { eventType: string; note: string | null }>(locale: Locale, event: E): E {
  const parts = event.eventType === "VERIFICATION_REJECTED" ? null : /^(Verified by passing |Submitted |)(.+?)(: \d+%| for mentor review|)$/.exec(event.note ?? "");
  return parts ? { ...event, note: `${parts[1]}${assessmentText(locale, parts[2]!)}${parts[3]}` } : event;
}

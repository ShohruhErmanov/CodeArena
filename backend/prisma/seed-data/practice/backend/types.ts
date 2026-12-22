import type { Check, JsonValue, RunCase } from "../../../../src/modules/practice/domain/checks.js";
import type { CheckText } from "../i18n/types.js";
import type { Difficulty } from "../types.js";

/**
 * Backend (Node.js) practice content is written in three languages side by side, so each
 * lesson, challenge and check carries its English, Uzbek and Russian text together. English
 * is canonical (the seed's columns and the grading labels); uz and ru are stored next to it.
 * Code, file names and expected outputs are never translated.
 */
export interface L {
  en: string;
  uz: string;
  ru: string;
}

export const LOCALES = ["en", "uz", "ru"] as const;
export type ContentLocale = (typeof LOCALES)[number];

/** A block of theory: paragraphs (lines starting with "- " are bullets) and an optional code sample. */
export interface LessonSection {
  heading: L;
  body: L;
  code?: string;
}

/** A worked example: what it shows, the code, and (optionally) what it prints. */
export interface LessonExample {
  title: L;
  body: L;
  code: string;
  output?: string;
}

export interface BackendLessonSource {
  number: number;
  title: L;
  summary: L;
  objectives: L[];
  sections: LessonSection[];
  examples: LessonExample[];
  recap: L[];
}

/** A check with its texts in every language; `options` of a choice may be code (one string for all). */
export interface LocalizedCheck {
  check: Check;
  uz: CheckText & { options?: string[] };
  ru: CheckText & { options?: string[] };
}

export type ChallengeKind = "QUIZ" | "CODE" | "DEBUG" | "PROJECT" | "TERMINAL";

export interface BackendChallengeSource {
  code: string;
  lesson: number;
  kind: ChallengeKind;
  title: L;
  description: L;
  learningObjective: L;
  instructions: L;
  difficulty: Difficulty;
  estimatedMinutes: number;
  /** index.js given to the learner (code challenges only). */
  starterJs?: string;
  checks: LocalizedCheck[];
}

type Text = string | L;
const all = (text: Text): L => (typeof text === "string" ? { en: text, uz: text, ru: text } : text);

function localized(base: Omit<Check, "label" | "hint">, label: L, hint: L, options?: Text[]): LocalizedCheck {
  const opts = options?.map(all);
  const check = { ...base, label: label.en, hint: hint.en, ...(opts ? { options: opts.map((o) => o.en) } : {}) } as Check;
  return {
    check,
    uz: { label: label.uz, hint: hint.uz, ...(opts ? { options: opts.map((o) => o.uz) } : {}) },
    ru: { label: label.ru, hint: hint.ru, ...(opts ? { options: opts.map((o) => o.ru) } : {}) },
  };
}

/** Quiz builders. The label is the question; the hint is the explanation shown after a wrong answer. */
export const q = {
  choice: (id: string, question: L, options: Text[], answer: number, hint: L, code?: string): LocalizedCheck =>
    localized({ id, type: "choice", answer, ...(code === undefined ? {} : { code }) } as Omit<Check, "label" | "hint">, question, hint, options),
  /** `accept`: regular expression sources matched against the whole (space-collapsed) answer, case-insensitively. */
  answer: (id: string, question: L, accept: string[], hint: L, extra: { code?: string; placeholder?: string } = {}): LocalizedCheck =>
    localized({ id, type: "answer", accept, ...extra } as Omit<Check, "label" | "hint">, question, hint),
};

/** Code builders: hidden test cases run in the Node.js sandbox (helpers on `t`: node/node-harness.ts). */
export const c = {
  run: (id: string, label: L, hint: L, ...cases: RunCase[]): LocalizedCheck => localized({ id, type: "run", cases } as Omit<Check, "label" | "hint">, label, hint),
  source: (id: string, label: L, hint: L, rules: { uses?: string[]; avoids?: string[] }): LocalizedCheck =>
    localized({ id, type: "source", ...rules } as Omit<Check, "label" | "hint">, label, hint),
};

/** A visible case: the learner may see the expression and its expected value in the failure message. */
export const shown = (expression: string, expect: JsonValue, before?: string): RunCase => ({ run: `return (${expression});`, expect, show: expression, ...(before === undefined ? {} : { before }) });

/** A hidden case: `body` must return a value; only the hint is shown on failure. */
export const hidden = (body: string, expect: JsonValue, before?: string): RunCase => ({ run: body, expect, ...(before === undefined ? {} : { before }) });

/** `before` that starts the program as `node index.js ...args`. */
export const argv = (...args: string[]): string => `process.argv.push(${args.map((a) => JSON.stringify(a)).join(", ")});`;

/** Output line `n` (1-based) of console.log, shown as "Line n" in a failure message. */
export const line = (n: number, expect: JsonValue, before?: string): RunCase => ({
  run: `return t.output()[${n - 1}] ?? null;`,
  expect,
  show: `Line ${n}`,
  ...(before === undefined ? {} : { before }),
});

/** Every console.log line, shown as "The output". */
export const output = (expect: JsonValue, before?: string): RunCase => ({ run: "return t.output();", expect, show: "The output", ...(before === undefined ? {} : { before }) });

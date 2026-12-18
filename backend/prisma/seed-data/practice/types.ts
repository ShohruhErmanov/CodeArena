import type { Check, CheckSpec, Count, JsonValue, MediaRule, RunCase, ValueRule } from "../../../src/modules/practice/domain/checks.js";

export type Difficulty = "BEGINNER" | "EASY" | "INTERMEDIATE" | "ADVANCED";

export interface SeedLesson {
  number: number;
  track: "HTML" | "CSS" | "GIT" | "JAVASCRIPT" | null;
  title: string | null;
  summary: string;
  status: "ACTIVE" | "PLACEHOLDER" | "UNSUPPORTED";
  note?: string;
}

/**
 * One practice challenge. Content authors edit these files; `npm --prefix backend run db:seed`
 * (after a build) writes them to the database. `checks` are the hidden validation rules;
 * their `label`s form the public requirement checklist.
 */
export interface SeedChallenge {
  /** Unique, stable id (kebab-case). Never rename a published challenge: progress refers to it. */
  code: string;
  lesson: number;
  title: string;
  description: string;
  difficulty: Difficulty;
  learningObjective: string;
  /** Plain text; lines starting with "- " render as a list. */
  instructions: string;
  starterHtml: string;
  starterCss: string;
  /** JavaScript challenges only. Their starterHtml is the given page; empty means "console, no page". */
  starterJs?: string;
  checks: Check[];
  estimatedMinutes: number;
  /** Challenge codes that must be completed first. Must be defined earlier in the list. */
  prerequisites: string[];
}

/** XP per difficulty: granted once per developer and challenge. */
export const XP_BY_DIFFICULTY: Record<Difficulty, number> = {
  BEGINNER: 10,
  EASY: 20,
  INTERMEDIATE: 35,
  ADVANCED: 50,
};

// ─── Check builders: keep challenge files short and readable ───

type Meta = { id: string; label: string; hint: string };

export const doctype = (m: Meta): Check => ({ ...m, type: "doctype" });

export const el = (m: Meta, selector: string, options: { count?: Count; text?: { minLength?: number; matches?: string }; attrs?: Array<{ name: string; nonEmpty?: boolean; oneOf?: string[]; matches?: string }> } = {}): Check => ({
  ...m,
  type: "element",
  selector,
  ...options,
});

export const css = (
  m: Meta,
  target: string,
  property: string | string[],
  options: { value?: ValueRule; pseudo?: string[]; media?: MediaRule; selector?: string } = {},
): Check => ({ ...m, type: "css", target, property, ...options });

export const cssAny = (m: Meta, property: string | string[], options: { value?: ValueRule; pseudo?: string[]; media?: MediaRule; selector?: string } = {}): Check => ({
  ...m,
  type: "cssAny",
  property,
  ...options,
});

export const anyOf = (m: Meta, ...checks: CheckSpec[]): Check => ({ ...m, type: "anyOf", checks });

/** Nested alternatives for anyOf (no id/label). */
export const alt = {
  el: (selector: string, options: { count?: Count; attrs?: Array<{ name: string; nonEmpty?: boolean; oneOf?: string[]; matches?: string }> } = {}): CheckSpec => ({ type: "element", selector, ...options }),
  css: (target: string, property: string | string[], options: { value?: ValueRule; pseudo?: string[]; media?: MediaRule; selector?: string } = {}): CheckSpec => ({
    type: "css",
    target,
    property,
    ...options,
  }),
  cssAny: (property: string | string[], options: { value?: ValueRule; pseudo?: string[]; media?: MediaRule; selector?: string } = {}): CheckSpec => ({ type: "cssAny", property, ...options }),
};

// ─── JavaScript builders (see RunCase in domain/checks.ts; helpers on `t` in javascript/js-harness.ts) ───

export const run = (m: Meta, ...cases: RunCase[]): Check => ({ ...m, type: "run", cases });

export const source = (m: Meta, rules: { uses?: string[]; avoids?: string[] }): Check => ({ ...m, type: "source", ...rules });

/** An expression the learner may see in the failure message, with its expected and actual value. */
export const shown = (expression: string, expect: JsonValue): RunCase => ({ run: `return (${expression});`, expect, show: expression });

/** A hidden expression: on failure only the check's hint is shown. */
export const hidden = (expression: string, expect: JsonValue): RunCase => ({ run: `return (${expression});`, expect });

/** A hidden sequence of steps; `body` must return a value. */
export const steps = (body: string, expect: JsonValue, before?: string): RunCase => ({ run: body, expect, ...(before === undefined ? {} : { before }) });

/** The given page of a DOM challenge, linked to the learner's app.js. */
export const page = (title: string, body: string): string => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
  <script src="app.js" defer></script>
</head>
<body>
${body}
</body>
</html>
`;

/** Common value patterns (regular expression sources, matched case-insensitively). */
export const V = {
  /** Any colour: hex, rgb(), hsl(), modern colour functions or a named colour. */
  color: String.raw`^(#[0-9a-f]{3,8}|(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix)\(.+\)|[a-z]+)$`,
  /** A non-zero length or percentage (shorthands allowed: at least one such token). */
  nonZeroLength: String.raw`(^|\s)-?(?=[\d.]*[1-9])(\d*\.)?\d+(px|rem|em|%|vh|vw|vmin|vmax|ch|ex|pt|cm|mm|in)(\s|$)`,
  rem: String.raw`(^|\s|\()(\d*\.)?\d+(rem|em)(\s|$|,|\))`,
};

import type { Check, CheckSpec, Count, JsonValue, MediaRule, RunCase, ValueRule } from "../../../src/modules/practice/domain/checks.js";
import type { ChallengeTranslations, LocalizedLessonContent } from "./backend/index.js";

export type Difficulty = "BEGINNER" | "EASY" | "INTERMEDIATE" | "ADVANCED";

export interface SeedLesson {
  number: number;
  track: "HTML" | "CSS" | "GIT" | "JAVASCRIPT" | "REACT" | "BACKEND" | "EXPRESS" | null;
  title: string | null;
  summary: string;
  status: "ACTIVE" | "PLACEHOLDER" | "UNSUPPORTED";
  note?: string;
  /** The presentation the lesson was written from (internal reference). */
  materialUrl?: string;
  /** Study text of the lesson in every language (backend tracks). */
  content?: LocalizedLessonContent;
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
  /** JavaScript and React (App.jsx) challenges only. Their starterHtml is the given page; in JavaScript, empty means "console, no page". */
  starterJs?: string;
  checks: Check[];
  estimatedMinutes: number;
  /** Challenge codes that must be completed first. Must be defined earlier in the list. */
  prerequisites: string[];
  /** Kind and uz/ru text stored with the challenge (backend tracks). */
  translations?: ChallengeTranslations;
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

// ─── React builders (helpers on `t` in src/modules/practice/react/react-harness.ts) ───

/**
 * The given index.html of a React challenge. `api` maps request paths to the JSON the page's
 * fetch() answers with; { $status: 500 } or { $offline: true } answers with a failure, and
 * { $delay, $body } answers later than usual.
 */
export const reactPage = (title: string, api?: Record<string, JsonValue>): string => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="root"></div>
${api ? `  <!-- What fetch() answers for each address -->\n  <script type="application/json" id="api">\n${JSON.stringify(api, null, 2).replace(/</g, "\\u003c")}\n  </script>\n` : ""}  <script type="module" src="App.jsx"></script>
</body>
</html>
`;

/** The given style.css of the React challenges: one look for the elements and classes they ask for. */
export const REACT_CSS = `body { margin: 0; padding: 20px; font-family: system-ui, sans-serif; color: #1c2333; background: #f5f7fb; line-height: 1.5; }
h1, h2, h3 { margin: 0 0 8px; line-height: 1.25; }
ul { padding-left: 20px; }
button, input, select, textarea { font: inherit; padding: 6px 12px; margin: 2px; border: 1px solid #b9c3d9; border-radius: 8px; background: #fff; }
button { cursor: pointer; background: #2563eb; border-color: #2563eb; color: #fff; }
button:disabled { opacity: 0.5; cursor: not-allowed; }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
a { color: #2563eb; }
a.active, [aria-current="page"], [aria-pressed="true"] { font-weight: 700; outline: 2px solid #f59e0b; }
label { display: block; margin: 8px 0; }
article, .card { padding: 12px 16px; margin: 8px 0; background: #fff; border: 1px solid #dde4f2; border-radius: 12px; }
table { width: 100%; border-collapse: collapse; background: #fff; }
th, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #dde4f2; }
.badge { padding: 2px 10px; border-radius: 999px; background: #e0e9ff; font-size: 0.85em; }
.error, [role="alert"] { color: #b91c1c; }
.empty, .loading { color: #64748b; }
.done { text-decoration: line-through; color: #64748b; }
.skeleton { height: 64px; margin: 8px 0; border-radius: 12px; background: #dde4f2; }
.dark { background: #111827; color: #f3f4f6; }
`;

/** Common value patterns (regular expression sources, matched case-insensitively). */
export const V = {
  /** Any colour: hex, rgb(), hsl(), modern colour functions or a named colour. */
  color: String.raw`^(#[0-9a-f]{3,8}|(rgba?|hsla?|oklch|oklab|lab|lch|hwb|color-mix)\(.+\)|[a-z]+)$`,
  /** A non-zero length or percentage (shorthands allowed: at least one such token). */
  nonZeroLength: String.raw`(^|\s)-?(?=[\d.]*[1-9])(\d*\.)?\d+(px|rem|em|%|vh|vw|vmin|vmax|ch|ex|pt|cm|mm|in)(\s|$)`,
  rem: String.raw`(^|\s|\()(\d*\.)?\d+(rem|em)(\s|$|,|\))`,
};

/**
 * Validation rules of practice challenges. A challenge stores a list of checks (JSON,
 * server-side only); the client sees only each check's id and label. Checks describe
 * what a solution must contain, never one exact solution, so different valid HTML and
 * CSS pass. Pure TypeScript: no Nest, no Prisma, no DOM.
 */

/** How many matching elements are needed. Default: at least one. */
export interface Count {
  min?: number;
  max?: number;
  exact?: number;
}

/** A CSS value condition. Values are compared lower-cased with whitespace collapsed. */
export interface ValueRule {
  oneOf?: string[];
  /** Regular expression source, tested case-insensitively. */
  matches?: string;
  notOneOf?: string[];
}

export interface AttrRule {
  name: string;
  nonEmpty?: boolean;
  oneOf?: string[];
  /** Regular expression source, tested case-insensitively against the raw attribute value. */
  matches?: string;
}

export interface TextRule {
  /** Trimmed text length; defaults to 1 when a text rule is given. */
  minLength?: number;
  matches?: string;
}

/**
 * Where a CSS rule must live: "any" (default) anywhere, "none" outside every @media,
 * or inside an @media whose condition mentions `feature` (e.g. "max-width").
 */
export type MediaRule = "any" | "none" | { feature: string };

/** Any JSON value: what a JavaScript case is expected to return. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

/**
 * One hidden JavaScript test. `run` is the body of an async function evaluated in the
 * sandbox after the learner's code; it sees their top-level names and the helper `t`
 * (javascript/js-harness.ts). Its return value is compared with `expect` in the API.
 */
export interface RunCase {
  run: string;
  expect: JsonValue;
  /** Runs before the learner's code, e.g. to fill localStorage. */
  before?: string;
  /** Only for cases the learner may see: what was called, quoted in the failure message. */
  show?: string;
}

export type CheckSpec =
  /** The document starts with <!DOCTYPE html>. */
  | { type: "doctype" }
  /** Every element that must be closed is closed, and tags are nested properly. */
  | { type: "wellFormed" }
  /** The stylesheet has no unclosed blocks, stray braces or declarations without a value. */
  | { type: "cssWellFormed" }
  /** No <script>, no on* event attributes, no javascript: URLs. */
  | { type: "htmlOnly" }
  /** Elements matching `selector` that also satisfy `text` and `attrs`; their number must satisfy `count`. */
  | { type: "element"; selector: string; count?: Count; text?: TextRule; attrs?: AttrRule[] }
  /** Every form control matching `selector` has a label (label[for], a wrapping label or aria-label). */
  | { type: "labelledControls"; selector: string; count?: Count }
  /** In-page links (href="#id") exist and each one points at an element with that id. */
  | { type: "anchorTargets"; count?: Count }
  /** No element matches `selector`. */
  | { type: "forbidden"; selector: string }
  /**
   * Some CSS rule applies to an element matching `target` and declares one of `property`
   * with a value satisfying `value` ("--*" stands for any custom property). `pseudo` requires the rule's selector to use one of
   * these pseudo-classes or pseudo-elements (e.g. "hover", "before"); `selector` is a
   * regular expression the rule's selector must match.
   */
  | { type: "css"; target: string; property: string | string[]; value?: ValueRule; pseudo?: string[]; media?: MediaRule; selector?: string }
  /** Some CSS rule anywhere declares one of `property` (optionally with a selector pattern, pseudo and media). */
  | { type: "cssAny"; property: string | string[]; value?: ValueRule; pseudo?: string[]; media?: MediaRule; selector?: string }
  /** At least `minRules` style rules inside @media conditions that mention `feature`. */
  | { type: "media"; feature: string; minRules?: number }
  /** An @keyframes animation with at least `minSteps` steps that some rule uses (animation / animation-name). */
  | { type: "keyframes"; minSteps?: number }
  /** Every class name in the HTML matches `pattern` (case-sensitive); at least `min` distinct class names. */
  | { type: "classNames"; pattern: string; min?: number }
  /** Custom properties: at least `minDefined` defined and `minUsed` declarations using var() on a defined one. */
  | { type: "customProperties"; minDefined: number; minUsed: number }
  /** No CSS selector matches the regular expression `selector`. */
  | { type: "cssAvoid"; selector: string }
  /** Passes when any nested check passes (alternative valid techniques, e.g. Flexbox or Grid). */
  | { type: "anyOf"; checks: CheckSpec[] }
  /** JavaScript: every case returns its expected value when run in the sandbox. */
  | { type: "run"; cases: RunCase[] }
  /** JavaScript: the code (without comments and strings) matches every `uses` and no `avoids` (case-sensitive regular expressions). */
  | { type: "source"; uses?: string[]; avoids?: string[] }
  /** JavaScript: the code loads without a syntax or runtime error. */
  | { type: "runs" }
  /**
   * Quiz: a multiple-choice question. The label is the question; `options` are public,
   * `answer` (the index of the right option) never leaves the server. `code` is an optional
   * snippet shown with the question (for example "what does this print?").
   */
  | { type: "choice"; options: string[]; answer: number; code?: string }
  /**
   * Quiz: a short typed answer (a predicted output line, a terminal command). It passes when
   * the trimmed answer, with runs of spaces collapsed, matches one `accept` pattern as a whole
   * (case-insensitive). The patterns never leave the server.
   */
  | { type: "answer"; accept: string[]; code?: string; placeholder?: string };

export type CheckType = CheckSpec["type"];

/** A top-level check: the public label is shown before submitting, the hint after a failure. */
export type Check = CheckSpec & { id: string; label: string; hint: string };

/** Checks every challenge gets after its own ones. */
export const STANDARD_CHECKS: readonly Check[] = [
  {
    id: "std-html-structure",
    type: "wellFormed",
    label: "Every HTML element you open is closed, in the right order",
    hint: "Close each element you open, and close inner elements before outer ones.",
  },
  {
    id: "std-css-syntax",
    type: "cssWellFormed",
    label: "The CSS has no syntax errors",
    hint: "Check that every { has a matching } and that every declaration looks like property: value;",
  },
  {
    id: "std-html-css-only",
    type: "htmlOnly",
    label: "Only HTML and CSS: no <script>, no on… event attributes, no javascript: links",
    hint: "These challenges are about HTML and CSS. Remove scripts, event-handler attributes and javascript: URLs.",
  },
];

export const JS_RUNS_CHECK_ID = "std-js-runs";

/** The same for JavaScript challenges, where the HTML and CSS are given and not graded. */
export const JS_STANDARD_CHECKS: readonly Check[] = [
  {
    id: JS_RUNS_CHECK_ID,
    type: "runs",
    label: "The code runs without syntax or runtime errors",
    hint: "Open the console, read the first error and fix the line it points to.",
  },
];

const JS_CHECK_TYPES: ReadonlySet<CheckType> = new Set<CheckType>(["run", "source", "runs"]);
const QUIZ_CHECK_TYPES: ReadonlySet<CheckType> = new Set<CheckType>(["choice", "answer"]);

/** A challenge is graded either as JavaScript, as a quiz or as HTML/CSS; parseChecks rejects a mixture. */
export const isJavaScript = (own: readonly Check[]): boolean => own.some((check) => JS_CHECK_TYPES.has(check.type));

/** A quiz: questions answered in a form, graded in the API without running anything. */
export const isQuiz = (own: readonly Check[]): boolean => own.length > 0 && own.every((check) => QUIZ_CHECK_TYPES.has(check.type));

/** The challenge's own checks followed by the standard ones (a quiz has none). */
export function effectiveChecks(own: readonly Check[]): Check[] {
  if (isQuiz(own)) return [...own];
  return [...own, ...(isJavaScript(own) ? JS_STANDARD_CHECKS : STANDARD_CHECKS)];
}

/** A quiz question as the client sees it: never the right option or the accepted answers. */
export type PublicQuestion =
  | { id: string; kind: "choice"; prompt: string; options: string[]; code?: string }
  | { id: string; kind: "text"; prompt: string; code?: string; placeholder?: string };

export function publicQuestions(own: readonly Check[]): PublicQuestion[] {
  return own.flatMap((check): PublicQuestion[] => {
    const code = check.type === "choice" || check.type === "answer" ? (check.code === undefined ? {} : { code: check.code }) : {};
    if (check.type === "choice") return [{ id: check.id, kind: "choice", prompt: check.label, options: [...check.options], ...code }];
    if (check.type === "answer") return [{ id: check.id, kind: "text", prompt: check.label, ...code, ...(check.placeholder === undefined ? {} : { placeholder: check.placeholder }) }];
    return [];
  });
}

/** What the client may see: the requirement checklist, without the rules behind it. */
export function publicRequirements(own: readonly Check[]): Array<{ id: string; label: string }> {
  return effectiveChecks(own).map(({ id, label }) => ({ id, label }));
}

export class CheckDefinitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CheckDefinitionError";
  }
}

const CHECK_TYPES: ReadonlySet<string> = new Set<CheckType>([
  "doctype",
  "wellFormed",
  "cssWellFormed",
  "htmlOnly",
  "element",
  "labelledControls",
  "anchorTargets",
  "forbidden",
  "css",
  "cssAny",
  "media",
  "keyframes",
  "classNames",
  "customProperties",
  "cssAvoid",
  "anyOf",
  "run",
  "source",
  "choice",
  "answer",
]);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function assertRegex(source: unknown, where: string): void {
  if (typeof source !== "string" || source.length === 0) throw new CheckDefinitionError(`${where} must be a non-empty regular expression`);
  try {
    new RegExp(source, "i");
  } catch {
    throw new CheckDefinitionError(`${where} is not a valid regular expression`);
  }
}

function assertString(value: unknown, where: string): asserts value is string {
  if (typeof value !== "string" || value.trim().length === 0) throw new CheckDefinitionError(`${where} must be a non-empty string`);
}

function assertCount(value: unknown, where: string): void {
  if (value === undefined) return;
  if (!isRecord(value)) throw new CheckDefinitionError(`${where} must be an object`);
  for (const key of Object.keys(value)) {
    if (!["min", "max", "exact"].includes(key)) throw new CheckDefinitionError(`${where}.${key} is not allowed`);
    const n = value[key];
    if (typeof n !== "number" || !Number.isInteger(n) || n < 0) throw new CheckDefinitionError(`${where}.${key} must be a non-negative integer`);
  }
}

function assertValueRule(value: unknown, where: string): void {
  if (value === undefined) return;
  if (!isRecord(value)) throw new CheckDefinitionError(`${where} must be an object`);
  if (value.matches !== undefined) assertRegex(value.matches, `${where}.matches`);
  for (const key of ["oneOf", "notOneOf"] as const) {
    const list = value[key];
    if (list !== undefined && (!Array.isArray(list) || list.some((item) => typeof item !== "string"))) throw new CheckDefinitionError(`${where}.${key} must be a list of strings`);
  }
}

function assertProperty(value: unknown, where: string): void {
  const list = Array.isArray(value) ? value : [value];
  if (list.length === 0) throw new CheckDefinitionError(`${where} must name a CSS property`);
  list.forEach((item, index) => assertString(item, `${where}[${index}]`));
}

function assertMedia(value: unknown, where: string): void {
  if (value === undefined || value === "any" || value === "none") return;
  if (!isRecord(value)) throw new CheckDefinitionError(`${where} must be "any", "none" or { feature }`);
  assertString(value.feature, `${where}.feature`);
}

/**
 * Validates the shape of one check spec (recursively for anyOf). Selector syntax is
 * checked separately by the validator, which has a DOM to parse selectors with.
 */
function assertSpec(spec: unknown, where: string): void {
  if (!isRecord(spec) || typeof spec.type !== "string" || !CHECK_TYPES.has(spec.type)) throw new CheckDefinitionError(`${where}.type is not a known check type`);
  switch (spec.type) {
    case "element":
      assertString(spec.selector, `${where}.selector`);
      assertCount(spec.count, `${where}.count`);
      if (spec.text !== undefined) {
        if (!isRecord(spec.text)) throw new CheckDefinitionError(`${where}.text must be an object`);
        if (spec.text.matches !== undefined) assertRegex(spec.text.matches, `${where}.text.matches`);
      }
      if (spec.attrs !== undefined) {
        if (!Array.isArray(spec.attrs)) throw new CheckDefinitionError(`${where}.attrs must be a list`);
        spec.attrs.forEach((attr: unknown, index) => {
          if (!isRecord(attr)) throw new CheckDefinitionError(`${where}.attrs[${index}] must be an object`);
          assertString(attr.name, `${where}.attrs[${index}].name`);
          if (attr.matches !== undefined) assertRegex(attr.matches, `${where}.attrs[${index}].matches`);
        });
      }
      return;
    case "labelledControls":
      assertString(spec.selector, `${where}.selector`);
      assertCount(spec.count, `${where}.count`);
      return;
    case "anchorTargets":
      assertCount(spec.count, `${where}.count`);
      return;
    case "forbidden":
      assertString(spec.selector, `${where}.selector`);
      return;
    case "css":
      assertString(spec.target, `${where}.target`);
      assertProperty(spec.property, `${where}.property`);
      assertValueRule(spec.value, `${where}.value`);
      assertMedia(spec.media, `${where}.media`);
      if (spec.selector !== undefined) assertRegex(spec.selector, `${where}.selector`);
      return;
    case "cssAny":
      assertProperty(spec.property, `${where}.property`);
      assertValueRule(spec.value, `${where}.value`);
      assertMedia(spec.media, `${where}.media`);
      if (spec.selector !== undefined) assertRegex(spec.selector, `${where}.selector`);
      return;
    case "media":
      assertString(spec.feature, `${where}.feature`);
      return;
    case "classNames":
      assertRegex(spec.pattern, `${where}.pattern`);
      return;
    case "customProperties":
      if (!Number.isInteger(spec.minDefined) || !Number.isInteger(spec.minUsed)) throw new CheckDefinitionError(`${where} needs integer minDefined and minUsed`);
      return;
    case "cssAvoid":
      assertRegex(spec.selector, `${where}.selector`);
      return;
    case "anyOf":
      if (!Array.isArray(spec.checks) || spec.checks.length < 2) throw new CheckDefinitionError(`${where}.checks needs at least two alternatives`);
      spec.checks.forEach((nested: unknown, index) => assertSpec(nested, `${where}.checks[${index}]`));
      return;
    case "run":
      if (!Array.isArray(spec.cases) || spec.cases.length === 0) throw new CheckDefinitionError(`${where}.cases must be a non-empty list`);
      spec.cases.forEach((item: unknown, index) => {
        const at = `${where}.cases[${index}]`;
        if (!isRecord(item)) throw new CheckDefinitionError(`${at} must be an object`);
        assertString(item.run, `${at}.run`);
        if (!/\breturn\b/.test(item.run)) throw new CheckDefinitionError(`${at}.run must return a value`);
        if (item.expect === undefined) throw new CheckDefinitionError(`${at}.expect is missing`);
        if (item.before !== undefined) assertString(item.before, `${at}.before`);
        if (item.show !== undefined) assertString(item.show, `${at}.show`);
      });
      return;
    case "choice":
      if (!Array.isArray(spec.options) || spec.options.length < 2 || spec.options.length > 6) throw new CheckDefinitionError(`${where}.options needs 2–6 options`);
      spec.options.forEach((option: unknown, index) => assertString(option, `${where}.options[${index}]`));
      if (new Set(spec.options).size !== spec.options.length) throw new CheckDefinitionError(`${where}.options must be distinct`);
      if (typeof spec.answer !== "number" || !Number.isInteger(spec.answer) || spec.answer < 0 || spec.answer >= spec.options.length) {
        throw new CheckDefinitionError(`${where}.answer must be the index of an option`);
      }
      if (spec.code !== undefined) assertString(spec.code, `${where}.code`);
      return;
    case "answer":
      if (!Array.isArray(spec.accept) || spec.accept.length === 0) throw new CheckDefinitionError(`${where}.accept must be a non-empty list`);
      spec.accept.forEach((pattern: unknown, index) => assertRegex(pattern, `${where}.accept[${index}]`));
      if (spec.code !== undefined) assertString(spec.code, `${where}.code`);
      if (spec.placeholder !== undefined) assertString(spec.placeholder, `${where}.placeholder`);
      return;
    case "source": {
      const patterns = [spec.uses ?? [], spec.avoids ?? []];
      if (!patterns.every(Array.isArray) || patterns.flat().length === 0) throw new CheckDefinitionError(`${where} needs uses or avoids patterns`);
      patterns.flat().forEach((pattern, index) => assertRegex(pattern, `${where} pattern ${index}`));
      return;
    }
    default:
      return;
  }
}

/** Validates untrusted JSON (database or seed) into the challenge's own checks. */
export function parseChecks(raw: unknown): Check[] {
  if (!Array.isArray(raw) || raw.length === 0) throw new CheckDefinitionError("checks must be a non-empty list");
  const ids = new Set<string>();
  raw.forEach((check: unknown, index) => {
    const where = `checks[${index}]`;
    if (!isRecord(check)) throw new CheckDefinitionError(`${where} must be an object`);
    assertString(check.id, `${where}.id`);
    if (!/^[a-z0-9-]{1,48}$/.test(check.id) || check.id.startsWith("std-")) throw new CheckDefinitionError(`${where}.id must be lower-case kebab-case and not start with std-`);
    if (ids.has(check.id)) throw new CheckDefinitionError(`${where}.id ${check.id} is duplicated`);
    ids.add(check.id);
    assertString(check.label, `${where}.label`);
    assertString(check.hint, `${where}.hint`);
    assertSpec(check, where);
  });
  const checks = raw as Check[];
  const quiz = checks.filter((check) => QUIZ_CHECK_TYPES.has(check.type));
  if (quiz.length > 0 && quiz.length < checks.length) throw new CheckDefinitionError("quiz questions cannot be mixed with other checks");
  const scripted = checks.filter((check) => JS_CHECK_TYPES.has(check.type));
  if (scripted.length > 0 && scripted.length < checks.length) throw new CheckDefinitionError("JavaScript checks cannot be mixed with HTML/CSS checks");
  if (scripted.length > 0 && !scripted.some((check) => check.type === "run")) throw new CheckDefinitionError("a JavaScript challenge needs at least one run check");
  return checks;
}

/** Every selector a check uses, for syntax validation against a DOM. */
export function selectorsOf(spec: CheckSpec): string[] {
  switch (spec.type) {
    case "element":
    case "labelledControls":
    case "forbidden":
      return [spec.selector];
    case "css":
      return [spec.target];
    case "anyOf":
      return spec.checks.flatMap(selectorsOf);
    default:
      return [];
  }
}

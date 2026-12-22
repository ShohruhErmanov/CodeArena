import { JSDOM, VirtualConsole } from "jsdom";
import { CheckDefinitionError, effectiveChecks, selectorsOf, type AttrRule, type Check, type CheckSpec, type Count, type MediaRule, type ValueRule } from "./checks.js";
import { parseCss, type CssSheet, type CssStyleRule } from "./css-parser.js";
import { checkHtmlStructure } from "./html-structure.js";
import { stripStatePseudos, usesPseudo } from "./selectors.js";

/**
 * Evaluates a learner's HTML and CSS against a challenge's checks.
 *
 * Safety: the HTML is only parsed, never run. jsdom is created without script
 * execution (its default) and without loading any resource (no stylesheet, image,
 * frame or network request), and its console is discarded so learner input never
 * reaches the server logs. The CSS is parsed by css-parser.ts. Inputs are size-limited
 * by the caller (20 000 characters each), so a run takes milliseconds.
 */

export interface SolutionInput {
  html: string;
  css: string;
}

export interface CheckOutcome {
  id: string;
  label: string;
  passed: boolean;
  /** Present when failed: what to correct. */
  message?: string;
}

interface Verdict {
  passed: boolean;
  /** Specific explanation, shown instead of the author's hint. */
  detail?: string;
}

interface Context {
  source: string;
  document: Document;
  sheet: CssSheet;
}

const ok: Verdict = { passed: true };
const fail = (detail?: string): Verdict => (detail === undefined ? { passed: false } : { passed: false, detail });
const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();
const regex = (source: string) => new RegExp(source, "i");

function countOk(n: number, count: Count = {}): boolean {
  if (count.exact !== undefined) return n === count.exact;
  return n >= (count.min ?? 1) && (count.max === undefined || n <= count.max);
}

function describeCount(count: Count = {}): string {
  if (count.exact !== undefined) return `exactly ${count.exact}`;
  if (count.max !== undefined) return `between ${count.min ?? 1} and ${count.max}`;
  return `at least ${count.min ?? 1}`;
}

function valueOk(value: string, rule: ValueRule | undefined): boolean {
  if (!rule) return true;
  const v = normalize(value);
  if (rule.oneOf && !rule.oneOf.some((option) => normalize(option) === v)) return false;
  if (rule.notOneOf && rule.notOneOf.some((option) => normalize(option) === v)) return false;
  if (rule.matches && !regex(rule.matches).test(v)) return false;
  return true;
}

function attrOk(element: Element, rule: AttrRule): boolean {
  const value = element.getAttribute(rule.name);
  if (value === null) return false;
  if (rule.nonEmpty && value.trim().length === 0) return false;
  if (rule.oneOf && !rule.oneOf.some((option) => option.toLowerCase() === value.trim().toLowerCase())) return false;
  if (rule.matches && !regex(rule.matches).test(value)) return false;
  return true;
}

function mediaOk(rule: CssStyleRule, media: MediaRule = "any"): boolean {
  if (media === "any") return true;
  if (media === "none") return rule.media.length === 0;
  const feature = media.feature.toLowerCase().replace(/\s+/g, "");
  return rule.media.some((condition) => condition.replace(/\s+/g, "").includes(feature));
}

function safeMatches(element: Element, selector: string): boolean {
  try {
    return element.matches(selector);
  } catch {
    // An invalid learner selector applies to nothing, as in a browser.
    return false;
  }
}

function properties(property: string | string[]): string[] {
  return (Array.isArray(property) ? property : [property]).map((p) => (p.startsWith("--") ? p : p.toLowerCase()));
}

/** "--*" stands for any custom property. */
function propertyWanted(wanted: readonly string[], property: string): boolean {
  return wanted.includes(property) || (property.startsWith("--") && wanted.includes("--*"));
}

type CssCheck = Extract<CheckSpec, { type: "css" | "cssAny" }>;

/** Selectors of rules that pass the media, pseudo and selector-pattern filters and declare a wanted property/value. */
function candidateSelectors(ctx: Context, spec: CssCheck): string[] {
  const wanted = properties(spec.property);
  const pattern = spec.selector ? regex(spec.selector) : null;
  const found: string[] = [];
  for (const rule of ctx.sheet.rules) {
    if (!mediaOk(rule, spec.media)) continue;
    if (!rule.declarations.some((d) => propertyWanted(wanted, d.property) && valueOk(d.value, spec.value))) continue;
    for (const selector of rule.selectors) {
      if (pattern && !pattern.test(selector)) continue;
      if (spec.pseudo && !usesPseudo(selector, spec.pseudo)) continue;
      found.push(selector);
    }
  }
  return found;
}

function evaluateCss(ctx: Context, spec: Extract<CheckSpec, { type: "css" }>): Verdict {
  const targets = Array.from(ctx.document.querySelectorAll(spec.target));
  if (targets.length === 0) return fail();
  const selectors = candidateSelectors(ctx, spec).map(stripStatePseudos);
  return targets.some((element) => selectors.some((selector) => safeMatches(element, selector))) ? ok : fail();
}

function evaluateKeyframes(ctx: Context, minSteps = 2): Verdict {
  const defined = ctx.sheet.keyframes.filter((k) => k.steps >= minSteps).map((k) => k.name.toLowerCase());
  if (defined.length === 0) return fail(`Define an animation with @keyframes name { … } and at least ${minSteps} steps (e.g. from and to).`);
  const used = ctx.sheet.rules.some((rule) =>
    rule.declarations.some(
      (d) => (d.property === "animation" || d.property === "animation-name") && d.value.toLowerCase().split(/[\s,]+/).some((token) => defined.includes(token)),
    ),
  );
  return used ? ok : fail("Your @keyframes is defined but no rule uses it: add animation: <name> <duration>; to an element's rule.");
}

function evaluateCustomProperties(ctx: Context, minDefined: number, minUsed: number): Verdict {
  const defined = new Set(ctx.sheet.rules.flatMap((rule) => rule.declarations.filter((d) => d.property.startsWith("--")).map((d) => d.property)));
  let used = 0;
  for (const rule of ctx.sheet.rules) {
    for (const d of rule.declarations) {
      for (const match of d.value.matchAll(/var\(\s*(--[\w-]+)/g)) {
        if (defined.has(match[1]!)) used++;
      }
    }
  }
  if (defined.size < minDefined) return fail(`Define at least ${minDefined} custom properties (found ${defined.size}).`);
  if (used < minUsed) return fail(`Use your custom properties with var(--name) in at least ${minUsed} declarations (found ${used}).`);
  return ok;
}

function evaluateLabelledControls(ctx: Context, selector: string, count?: Count): Verdict {
  const controls = Array.from(ctx.document.querySelectorAll(selector));
  if (!countOk(controls.length, count)) return fail(`Expected ${describeCount(count)} form controls, found ${controls.length}.`);
  const labels = Array.from(ctx.document.querySelectorAll("label"));
  const unlabelled = controls.filter((control) => {
    const id = control.getAttribute("id");
    if (id && labels.some((label) => label.getAttribute("for") === id && (label.textContent ?? "").trim().length > 0)) return false;
    if (control.closest("label")) return false;
    return !((control.getAttribute("aria-label") ?? "").trim() || (control.getAttribute("aria-labelledby") ?? "").trim());
  });
  if (unlabelled.length === 0) return ok;
  const names = unlabelled.slice(0, 3).map((c) => `<${c.tagName.toLowerCase()}${c.getAttribute("name") ? ` name="${c.getAttribute("name")}"` : ""}>`);
  return fail(`These controls have no label: ${names.join(", ")}. Give each an id and a <label for="that-id">.`);
}

function evaluateAnchorTargets(ctx: Context, count?: Count): Verdict {
  const links = Array.from(ctx.document.querySelectorAll('a[href^="#"]')).filter((a) => (a.getAttribute("href") ?? "").length > 1);
  if (!countOk(links.length, count)) return fail(`Expected ${describeCount(count)} in-page links like <a href="#section">, found ${links.length}.`);
  const broken = links.map((a) => a.getAttribute("href")!).filter((href) => {
    let id = href.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      return true;
    }
    return ctx.document.getElementById(id) === null;
  });
  return broken.length === 0 ? ok : fail(`No element has the id these links point to: ${broken.slice(0, 3).join(", ")}.`);
}

function evaluateHtmlOnly(ctx: Context): Verdict {
  if (ctx.document.querySelector("script")) return fail("Remove the <script> element.");
  for (const element of Array.from(ctx.document.querySelectorAll("*"))) {
    for (const attr of Array.from(element.attributes)) {
      if (/^on/i.test(attr.name)) return fail(`Remove the ${attr.name} attribute from <${element.tagName.toLowerCase()}>.`);
      if (/^\s*javascript:/i.test(attr.value)) return fail(`Remove the javascript: URL from <${element.tagName.toLowerCase()}>.`);
    }
  }
  return ok;
}

function evaluate(ctx: Context, spec: CheckSpec): Verdict {
  switch (spec.type) {
    case "doctype":
      return /^\s*(?:<!--[\s\S]*?-->\s*)*<!doctype\s+html\s*>/i.test(ctx.source) ? ok : fail();
    case "wellFormed": {
      const problems = checkHtmlStructure(ctx.source);
      return problems.length === 0 ? ok : fail(problems.slice(0, 3).map((p) => `Line ${p.line}: ${p.message}`).join(" "));
    }
    case "cssWellFormed":
      return ctx.sheet.errors.length === 0 ? ok : fail(ctx.sheet.errors.slice(0, 3).join(" "));
    case "htmlOnly":
      return evaluateHtmlOnly(ctx);
    case "element": {
      const matches = Array.from(ctx.document.querySelectorAll(spec.selector)).filter((element) => {
        if (spec.text) {
          const text = (element.textContent ?? "").replace(/\s+/g, " ").trim();
          if (text.length < (spec.text.minLength ?? 1)) return false;
          if (spec.text.matches && !regex(spec.text.matches).test(text)) return false;
        }
        return (spec.attrs ?? []).every((rule) => attrOk(element, rule));
      });
      return countOk(matches.length, spec.count) ? ok : fail();
    }
    case "labelledControls":
      return evaluateLabelledControls(ctx, spec.selector, spec.count);
    case "anchorTargets":
      return evaluateAnchorTargets(ctx, spec.count);
    case "forbidden":
      return ctx.document.querySelector(spec.selector) === null ? ok : fail();
    case "css":
      return evaluateCss(ctx, spec);
    case "cssAny":
      return candidateSelectors(ctx, spec).length > 0 ? ok : fail();
    case "media": {
      const n = ctx.sheet.rules.filter((rule) => mediaOk(rule, { feature: spec.feature })).length;
      return n >= (spec.minRules ?? 1) ? ok : fail();
    }
    case "keyframes":
      return evaluateKeyframes(ctx, spec.minSteps);
    case "classNames": {
      // Class names are case-sensitive: cardTitle must not pass a lower-case naming rule.
      const pattern = new RegExp(spec.pattern);
      const names = new Set(Array.from(ctx.document.querySelectorAll("[class]")).flatMap((element) => Array.from(element.classList)));
      const wrong = [...names].filter((name) => !pattern.test(name));
      if (wrong.length > 0) return fail(`These class names do not follow the naming rule: ${wrong.slice(0, 4).join(", ")}.`);
      return names.size >= (spec.min ?? 1) ? ok : fail();
    }
    case "customProperties":
      return evaluateCustomProperties(ctx, spec.minDefined, spec.minUsed);
    case "cssAvoid": {
      const pattern = regex(spec.selector);
      const offending = ctx.sheet.rules.flatMap((rule) => rule.selectors).filter((selector) => pattern.test(selector));
      return offending.length === 0 ? ok : fail(`Change these selectors: ${offending.slice(0, 3).join(", ")}.`);
    }
    case "anyOf":
      return spec.checks.some((nested) => evaluate(ctx, nested).passed) ? ok : fail();
    case "run":
    case "source":
    case "runs":
    case "choice":
    case "answer":
      // JavaScript is graded in the sandbox (javascript/js-grader.ts) and quizzes by domain/quiz.ts, never by this static validator.
      return fail();
  }
}

function withDocument<T>(html: string, use: (document: Document) => T): T {
  // Default jsdom options: scripts are not run and no subresource is fetched.
  const dom = new JSDOM(html, { virtualConsole: new VirtualConsole() });
  try {
    return use(dom.window.document);
  } finally {
    dom.window.close();
  }
}

/** Runs the challenge's checks plus the standard ones. Never throws for learner input. */
export function evaluateSolution(ownChecks: readonly Check[], input: SolutionInput): CheckOutcome[] {
  return withDocument(input.html, (document) => {
    const styleText = Array.from(document.querySelectorAll("style")).map((style) => style.textContent ?? "");
    const ctx: Context = { source: input.html, document, sheet: parseCss([input.css, ...styleText].join("\n")) };
    return effectiveChecks(ownChecks).map((check) => {
      let verdict: Verdict;
      try {
        verdict = evaluate(ctx, check);
      } catch {
        verdict = fail();
      }
      return verdict.passed ? { id: check.id, label: check.label, passed: true } : { id: check.id, label: check.label, passed: false, message: verdict.detail ?? check.hint };
    });
  });
}

/** Content validation: every selector in the checks parses. Throws CheckDefinitionError otherwise. */
export function assertSelectorsValid(checks: readonly Check[]): void {
  withDocument("<!DOCTYPE html><html><body></body></html>", (document) => {
    for (const check of checks) {
      for (const selector of selectorsOf(check)) {
        try {
          document.querySelector(selector);
        } catch {
          throw new CheckDefinitionError(`Check ${check.id}: invalid selector "${selector}"`);
        }
      }
    }
  });
}

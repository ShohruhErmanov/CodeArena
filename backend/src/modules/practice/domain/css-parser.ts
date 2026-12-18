/**
 * A small, forgiving CSS parser for validating learner stylesheets. It keeps exactly
 * what the checks need (style rules with their selectors, declarations and enclosing
 * @media conditions, plus @keyframes) and reports the syntax mistakes learners make
 * most (unclosed blocks, stray braces, declarations without a colon or value).
 * Pure and linear in the input size; it never evaluates anything.
 */

export interface CssDeclaration {
  /** Lower-cased, except custom properties (--name), which are case-sensitive. */
  property: string;
  /** Trimmed, whitespace collapsed, without !important. */
  value: string;
  important: boolean;
}

export interface CssStyleRule {
  selectors: string[];
  declarations: CssDeclaration[];
  /** Conditions of the enclosing @media rules, outermost first. */
  media: string[];
}

export interface CssKeyframes {
  name: string;
  /** Number of keyframe blocks (from, to, 50%…). */
  steps: number;
}

export interface CssSheet {
  rules: CssStyleRule[];
  keyframes: CssKeyframes[];
  errors: string[];
}

const MAX_ERRORS = 5;
const GROUPING_AT_RULES = new Set(["media", "supports", "container", "layer", "document"]);

/** Index of the first `stop` character at nesting depth 0, outside strings and brackets; -1 if none. */
function findTopLevel(text: string, from: number, stops: string): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = from; i < text.length; i++) {
    const ch = text[i]!;
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth++;
    else if ((ch === ")" || ch === "]") && depth > 0) depth--;
    else if (depth === 0 && stops.includes(ch)) return i;
  }
  return -1;
}

/** Index of the `}` matching the `{` at `open`, or -1. */
function findBlockEnd(text: string, open: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < text.length; i++) {
    const ch = text[i]!;
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Splits on `separator` at nesting depth 0 (outside strings, brackets and braces). */
export function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quote) {
      if (ch === "\\") i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[" || ch === "{") depth++;
    else if ((ch === ")" || ch === "]" || ch === "}") && depth > 0) depth--;
    else if (depth === 0 && ch === separator) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

const collapse = (text: string) => text.replace(/\s+/g, " ").trim();
const shorten = (text: string) => {
  const flat = collapse(text);
  return flat.length > 40 ? `${flat.slice(0, 40)}…` : flat;
};

function parseDeclarations(body: string, errors: string[]): CssDeclaration[] {
  const declarations: CssDeclaration[] = [];
  for (const part of splitTopLevel(body, ";")) {
    const raw = part.trim();
    if (raw.length === 0) continue;
    // Nested rules (CSS nesting) are outside what these challenges teach: skip them.
    if (raw.includes("{")) continue;
    const colon = raw.indexOf(":");
    if (colon <= 0) {
      errors.push(`"${shorten(raw)}" is not a declaration: write property: value;`);
      continue;
    }
    const name = raw.slice(0, colon).trim();
    let value = collapse(raw.slice(colon + 1));
    const important = /!\s*important$/i.test(value);
    if (important) value = value.replace(/!\s*important$/i, "").trim();
    if (!/^-{0,2}[a-zA-Z][\w-]*$/.test(name)) {
      errors.push(`"${shorten(name)}" is not a valid property name`);
      continue;
    }
    if (value.length === 0) {
      errors.push(`The property "${name}" has no value`);
      continue;
    }
    declarations.push({ property: name.startsWith("--") ? name : name.toLowerCase(), value, important });
  }
  return declarations;
}

function countBlocks(body: string): number {
  let count = 0;
  let i = 0;
  while (i < body.length) {
    const open = findTopLevel(body, i, "{");
    if (open === -1) break;
    const end = findBlockEnd(body, open);
    count++;
    if (end === -1) break;
    i = end + 1;
  }
  return count;
}

function parseBlockList(text: string, media: string[], sheet: CssSheet): void {
  let i = 0;
  while (i < text.length) {
    const stop = findTopLevel(text, i, "{;}");
    if (stop === -1) {
      if (text.slice(i).trim().length > 0) sheet.errors.push(`"${shorten(text.slice(i))}" is missing its { … } block`);
      return;
    }
    const prelude = text.slice(i, stop).trim();
    const ch = text[stop]!;
    if (ch === ";") {
      // @import, @charset… or a stray declaration outside any rule.
      if (prelude.length > 0 && !prelude.startsWith("@")) sheet.errors.push(`"${shorten(prelude)}" is outside any rule`);
      i = stop + 1;
      continue;
    }
    if (ch === "}") {
      sheet.errors.push(`An extra } appears${prelude ? ` after "${shorten(prelude)}"` : ""}`);
      i = stop + 1;
      continue;
    }
    const end = findBlockEnd(text, stop);
    if (end === -1) sheet.errors.push(`The block "${shorten(prelude) || "{"}" is never closed with }`);
    const body = text.slice(stop + 1, end === -1 ? text.length : end);
    if (prelude.startsWith("@")) {
      const name = (/^@([\w-]+)/.exec(prelude)?.[1] ?? "").toLowerCase();
      const params = collapse(prelude.slice(name.length + 1));
      if (name === "media") parseBlockList(body, [...media, params.toLowerCase()], sheet);
      else if (GROUPING_AT_RULES.has(name)) parseBlockList(body, media, sheet);
      else if (name === "keyframes" || name.endsWith("-keyframes")) {
        if (params.length > 0) sheet.keyframes.push({ name: params.replace(/^["']|["']$/g, ""), steps: countBlocks(body) });
      }
      // @font-face, @page and other at-rules carry nothing the checks use.
    } else if (prelude.length === 0) {
      sheet.errors.push("A { … } block has no selector before it");
    } else {
      const selectors = splitTopLevel(prelude, ",").map(collapse).filter((s) => s.length > 0);
      sheet.rules.push({ selectors, declarations: parseDeclarations(body, sheet.errors), media });
    }
    if (end === -1) return;
    i = end + 1;
  }
}

export function parseCss(source: string): CssSheet {
  const sheet: CssSheet = { rules: [], keyframes: [], errors: [] };
  let text = source.replace(/\/\*[\s\S]*?\*\//g, " ");
  const unterminated = text.indexOf("/*");
  if (unterminated !== -1) {
    sheet.errors.push("A /* comment is never closed with */");
    text = text.slice(0, unterminated);
  }
  parseBlockList(text, [], sheet);
  sheet.errors = sheet.errors.slice(0, MAX_ERRORS);
  return sheet;
}

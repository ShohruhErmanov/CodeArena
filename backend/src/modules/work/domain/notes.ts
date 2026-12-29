import { DESCRIPTION_WORDS, type NoteRule } from "../../../config/work.js";
import { codeOnly } from "../../practice/domain/js-source.js";

export interface Note { rule: NoteRule; line: number | null }

/** Rules about single lines, read without comments and without what stands in strings. */
const LINES: readonly [NoteRule, RegExp][] = [
  ["VAR", /\bvar\s+[\w$[{]/],
  // `== null` asks for null and undefined at once and is wanted.
  ["LOOSE_EQUALITY", /(^|[^=!<>])[=!]=(?!=)(?!\s*null\b)/],
  ["CONSOLE_LOG", /\bconsole\.(log|debug)\s*\(/],
  ["DEBUGGER", /\bdebugger\b/],
  // A text without anything put into it is harmless.
  ["INNER_HTML", /(\.(inner|outer)HTML\s*\+?=(?!=)(?!\s*(""|'')\s*;?\s*$)|\.insertAdjacentHTML\s*\()/],
];
const TODO = /(\/\/|\/\*|^\s*\*).*\b(TODO|FIXME)\b/;
const EMPTY_CATCH = /\bcatch\s*(\([^)]*\))?\s*\{\s*\}/g;

/**
 * What a reviewer would remark about the way it is written. Only lines that were not there at the start count, and each rule
 * speaks once. A light reading, not a parser: it asks for nothing and blocks nothing.
 */
export function notesOn(code: string, starter: string): Note[] {
  const given = new Set(starter.split("\n").map((line) => line.trim()));
  const raw = code.split("\n");
  const own = (index: number) => !given.has(raw[index]!.trim());
  const read = codeOnly(code, true);
  const lines = read.split("\n");
  const notes: Note[] = [];
  const add = (rule: NoteRule, index: number) => {
    if (index >= 0) notes.push({ rule, line: index + 1 });
  };
  for (const [rule, pattern] of LINES) add(rule, lines.findIndex((line, i) => own(i) && pattern.test(line)));
  // A comment inside may say why the error can be ignored, so the block has to be empty in the text as written.
  const lineOf = (text: string, at: number) => text.slice(0, at).split("\n").length - 1;
  const silent = new Set([...code.matchAll(EMPTY_CATCH)].map((m) => lineOf(code, m.index)));
  add("EMPTY_CATCH", [...read.matchAll(EMPTY_CATCH)].map((m) => lineOf(read, m.index)).find((i) => silent.has(i) && own(i)) ?? -1);
  add("TODO", raw.findIndex((line, i) => own(i) && TODO.test(line)));
  return notes.sort((a, b) => a.line! - b.line!);
}

const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/** The title should name the change, the description its reason. */
export function notesOnText(title: string, description: string): Note[] {
  return [
    ...(words(title) < 2 ? [{ rule: "PR_TITLE" as const, line: null }] : []),
    ...(words(description) < DESCRIPTION_WORDS || description.trim() === title.trim() ? [{ rule: "PR_DESCRIPTION" as const, line: null }] : []),
  ];
}

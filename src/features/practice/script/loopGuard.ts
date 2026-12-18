/**
 * Endless-loop protection for the page preview. A page script shares its iframe's thread,
 * and some browsers run that iframe on the same thread as CodeArena itself, so an endless
 * loop could freeze the whole tab. Before the preview runs, every loop condition gets a
 * call to a guard that throws after a time limit. Insertions stay on the same line, so
 * error line numbers are still the learner's own. Submitted code is never changed.
 */
export const LOOP_GUARD = "__codearenaLoop";

const REGEX_BEFORE = /(?:^|[([{,;=:?!&|+\-*%^~<>]|\b(?:return|typeof|case|in|of|delete|void|throw|new|else|do|await|yield))\s*$/;

/** Index just after the string, comment, regular expression or template starting at `i`, or null. */
function skipLiteral(code: string, i: number): number | null {
  const char = code[i];
  if (char === "/" && code[i + 1] === "/") {
    const end = code.indexOf("\n", i);
    return end === -1 ? code.length : end;
  }
  if (char === "/" && code[i + 1] === "*") {
    const end = code.indexOf("*/", i + 2);
    return end === -1 ? code.length : end + 2;
  }
  if (char === '"' || char === "'") {
    for (let j = i + 1; j < code.length; j++) {
      if (code[j] === "\\") j++;
      else if (code[j] === char || code[j] === "\n") return j + 1;
    }
    return code.length;
  }
  if (char === "`") return skipTemplate(code, i);
  if (char === "/" && REGEX_BEFORE.test(code.slice(Math.max(0, i - 40), i))) {
    let inClass = false;
    for (let j = i + 1; j < code.length && code[j] !== "\n"; j++) {
      if (code[j] === "\\") j++;
      else if (code[j] === "[") inClass = true;
      else if (code[j] === "]") inClass = false;
      else if (code[j] === "/" && !inClass) return j + 1;
    }
  }
  return null;
}

function skipTemplate(code: string, start: number): number {
  let i = start + 1;
  while (i < code.length) {
    if (code[i] === "\\") i += 2;
    else if (code[i] === "`") return i + 1;
    else if (code.startsWith("${", i)) {
      let depth = 1;
      i += 2;
      while (i < code.length && depth > 0) {
        const next = skipLiteral(code, i);
        if (next !== null) {
          i = next;
          continue;
        }
        if (code[i] === "{") depth++;
        else if (code[i] === "}") depth--;
        i++;
      }
    } else i++;
  }
  return i;
}

/** Where the condition of `for (init; condition; …)` starts, or null for for…of and for…in. */
function forCondition(code: string, open: number): number | null {
  let depth = 0;
  for (let i = open; i < code.length; ) {
    const next = skipLiteral(code, i);
    if (next !== null) {
      i = next;
      continue;
    }
    const char = code[i]!;
    if ("([{".includes(char)) depth++;
    else if (")]}".includes(char) && --depth === 0) return null;
    else if (char === ";" && depth === 1) return i + 1;
    i++;
  }
  return null;
}

export function guardLoops(code: string): string {
  const insertions: Array<{ at: number; text: string }> = [];
  for (let i = 0; i < code.length; ) {
    const literal = skipLiteral(code, i);
    if (literal !== null) {
      i = literal;
      continue;
    }
    const word = /^[\w$]+/.exec(code.slice(i, i + 64))?.[0];
    if (!word) {
      i++;
      continue;
    }
    const open = /^\s*\(/.exec(code.slice(i + word.length, i + word.length + 64));
    if (open && code[i - 1] !== "." && (word === "while" || word === "for")) {
      const paren = i + word.length + open[0].length - 1;
      const at = word === "while" ? paren + 1 : forCondition(code, paren);
      // "while (a)" becomes "while (guard(), a)"; "for (;;)" becomes "for (;guard();)".
      if (at !== null) insertions.push({ at, text: /^\s*;/.test(code.slice(at)) ? `${LOOP_GUARD}()` : `${LOOP_GUARD}(), ` });
    }
    i += word.length;
  }
  let result = "";
  let from = 0;
  for (const { at, text } of insertions.sort((a, b) => a.at - b.at)) {
    result += code.slice(from, at) + text;
    from = at;
  }
  return result + code.slice(from);
}

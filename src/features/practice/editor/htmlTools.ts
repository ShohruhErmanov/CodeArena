/**
 * Small HTML helpers for the practice editor. Monaco's HTML mode ships completion, hover,
 * folding and formatting, but no diagnostics and no "close the tag on >". These pure
 * functions fill that gap; they know nothing about Monaco, so they are unit tested on
 * their own. They only help the learner while typing: grading stays on the server.
 */

/** Elements that never have a closing tag. */
const VOID_ELEMENTS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** Elements whose closing tag the HTML parser may infer, so a missing one is not an error. */
const OPTIONAL_END = new Set(["html", "head", "body", "p", "li", "dt", "dd", "option", "optgroup", "thead", "tbody", "tfoot", "tr", "td", "th", "colgroup", "caption", "rt", "rp"]);

/** Elements whose content is raw text: tags inside them are not markup. */
const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);

/**
 * The closing tag to insert when the learner has just typed the `>` of an opening tag,
 * or null. `before` is the line text up to and including that `>`, `after` the rest
 * of the line (no insert when the closing tag is already there).
 */
export function closingTagFor(before: string, after: string): string | null {
  if (!before.endsWith(">") || before.endsWith("/>") || before.endsWith("->")) return null;
  const open = before.lastIndexOf("<");
  if (open === -1) return null;
  const tag = before.slice(open + 1, -1);
  // "<p>a >" is text after a finished tag; in title="a > b" the tag is not over yet.
  if (!isSingleTag(tag)) return null;
  const name = /^([a-zA-Z][\w-]*)/.exec(tag)?.[1];
  if (!name) return null;
  const lower = name.toLowerCase();
  if (VOID_ELEMENTS.has(lower)) return null;
  const closing = `</${name}>`;
  if (after.trimStart().toLowerCase().startsWith(closing.toLowerCase())) return null;
  return closing;
}

/** True when `text` (between "<" and the final ">") is one tag: no unquoted ">" and no open quote. */
function isSingleTag(text: string): boolean {
  let quote: string | null = null;
  for (const char of text) {
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ">") {
      return false;
    }
  }
  return quote === null;
}

export type HtmlProblemCode = "unclosedTag" | "unexpectedClose" | "mismatchedClose" | "unclosedComment" | "unterminatedTag" | "scriptNotAllowed" | "eventAttribute" | "javascriptUrl";

export interface HtmlProblem {
  code: HtmlProblemCode;
  /** Offsets into the source: [start, end). */
  start: number;
  end: number;
  /** Tag names shown in the message. */
  params: Record<string, string>;
  severity: "error" | "warning";
}

interface OpenTag {
  name: string;
  start: number;
  end: number;
}

/**
 * Structural problems a browser would silently repair (unclosed or stray tags) plus the
 * practice rules every challenge states openly: no scripts, no on… attributes, no
 * javascript: URLs. Problems are capped so a broken paste cannot flood the editor.
 */
export function htmlProblems(source: string, limit = 50): HtmlProblem[] {
  const problems: HtmlProblem[] = [];
  const stack: OpenTag[] = [];
  const add = (problem: HtmlProblem) => problems.length < limit && problems.push(problem);
  let index = 0;

  while (index < source.length && problems.length < limit) {
    const lt = source.indexOf("<", index);
    if (lt === -1) break;

    if (source.startsWith("<!--", lt)) {
      const close = source.indexOf("-->", lt + 4);
      if (close === -1) {
        add({ code: "unclosedComment", start: lt, end: lt + 4, params: {}, severity: "error" });
        break;
      }
      index = close + 3;
      continue;
    }
    if (source.startsWith("<!", lt) || source.startsWith("<?", lt)) {
      const close = source.indexOf(">", lt);
      index = close === -1 ? source.length : close + 1;
      continue;
    }

    const closing = source[lt + 1] === "/";
    const nameMatch = /^[a-zA-Z][\w-]*/.exec(source.slice(lt + (closing ? 2 : 1)));
    if (!nameMatch) {
      // A lone "<" in text (e.g. "a < b") is not a tag.
      index = lt + 1;
      continue;
    }
    const name = nameMatch[0];
    const lower = name.toLowerCase();
    const gt = tagEnd(source, lt + 1);
    if (gt === -1) {
      add({ code: "unterminatedTag", start: lt, end: lt + 1 + (closing ? 1 : 0) + name.length, params: { tag: name }, severity: "error" });
      break;
    }
    const tagText = source.slice(lt, gt + 1);
    const nameEnd = lt + (closing ? 2 : 1) + name.length;

    if (closing) {
      closeTag(stack, { name: lower, start: lt, end: gt + 1 }, add);
      index = gt + 1;
      continue;
    }

    checkRules(lower, tagText, lt, add);
    const selfClosing = tagText.endsWith("/>");
    if (RAW_TEXT.has(lower) && !selfClosing) {
      const endTag = new RegExp(`</${lower}\\s*>`, "i");
      const rest = source.slice(gt + 1);
      const found = endTag.exec(rest);
      if (!found) {
        add({ code: "unclosedTag", start: lt + 1, end: nameEnd, params: { tag: name }, severity: "error" });
        break;
      }
      index = gt + 1 + found.index + found[0].length;
      continue;
    }
    if (!VOID_ELEMENTS.has(lower) && !selfClosing) stack.push({ name: lower, start: lt + 1, end: nameEnd });
    index = gt + 1;
  }

  for (const open of stack) {
    if (!OPTIONAL_END.has(open.name)) add({ code: "unclosedTag", start: open.start, end: open.end, params: { tag: open.name }, severity: "error" });
  }
  return problems.sort((a, b) => a.start - b.start);
}

/** Index of the ">" that ends the tag starting before `from`, skipping quoted values. */
function tagEnd(source: string, from: number): number {
  let quote: string | null = null;
  for (let i = from; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ">") {
      return i;
    } else if (char === "<") {
      return -1;
    }
  }
  return -1;
}

function closeTag(stack: OpenTag[], tag: OpenTag, add: (problem: HtmlProblem) => void) {
  const at = stack.map((open) => open.name).lastIndexOf(tag.name);
  if (at === -1) {
    if (!OPTIONAL_END.has(tag.name)) add({ code: "unexpectedClose", start: tag.start, end: tag.end, params: { tag: tag.name }, severity: "error" });
    return;
  }
  // Everything opened after the matching tag is closed implicitly; flag the ones that need an end tag.
  for (const open of stack.splice(at).slice(1)) {
    if (!OPTIONAL_END.has(open.name)) add({ code: "mismatchedClose", start: open.start, end: open.end, params: { tag: open.name, closing: tag.name }, severity: "error" });
  }
}

function checkRules(name: string, tagText: string, start: number, add: (problem: HtmlProblem) => void) {
  if (name === "script") add({ code: "scriptNotAllowed", start, end: start + tagText.length, params: { tag: name }, severity: "warning" });
  for (const match of tagText.matchAll(/\s(on[a-z]+)\s*=/gi)) {
    const at = start + (match.index ?? 0) + 1;
    add({ code: "eventAttribute", start: at, end: at + (match[1]?.length ?? 0), params: { attribute: match[1] ?? "" }, severity: "warning" });
  }
  for (const match of tagText.matchAll(/=\s*["']?\s*(javascript:)/gi)) {
    const at = start + (match.index ?? 0) + match[0].length - (match[1]?.length ?? 0);
    add({ code: "javascriptUrl", start: at, end: at + (match[1]?.length ?? 0), params: { tag: name }, severity: "warning" });
  }
}

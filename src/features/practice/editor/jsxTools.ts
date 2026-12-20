import { closingTagFor } from "./htmlTools";

/** Small JSX helpers for the editor. They only color and complete text, so a rare miss is harmless. */

/** A whole opening tag whose {expressions} have been emptied. */
const OPENING_TAG = /^<([A-Za-z][\w.]*)(?:\s+[A-Za-z][\w:-]*(?:=(?:"[^"]*"|'[^']*'|\{\}))?|\s*\{\})*\s*>$/;

/** The closing tag to insert after a typed ">", or null. `before` ends with that ">". */
export function jsxClosingTag(before: string, after: string): string | null {
  if (before.endsWith("<>")) return after.trimStart().startsWith("</>") ? null : "</>";
  // Walk back to the "<" of this tag, over balanced braces: onClick={() => save()} contains a ">".
  let depth = 0;
  let tag = ">";
  for (let i = before.length - 2; i >= 0; i--) {
    const char = before[i]!;
    if (char === "}") {
      if (depth++ === 0) tag = `}${tag}`;
    } else if (char === "{") {
      if (depth === 0) return null;
      if (--depth === 0) tag = `{${tag}`;
    } else if (depth === 0) {
      tag = char + tag;
      if (char === "<") {
        if (/[\w$)\]]/.test(before[i - 1] ?? "")) return null;
        break;
      }
    }
  }
  const name = OPENING_TAG.exec(tag)?.[1];
  if (!name) return null;
  if (/^[a-z]+$/.test(name)) return closingTagFor(`<${name}>`, after);
  return after.trimStart().startsWith(`</${name}>`) ? null : `</${name}>`;
}

export interface JsxRange {
  kind: "tag" | "attribute";
  start: number;
  end: number;
}

const blank = (text: string) => text.replace(/[^\n]/g, " ");

/** Tag and attribute names in the code: Monaco's JavaScript grammar does not know JSX. */
export function jsxRanges(source: string): JsxRange[] {
  const code = source.replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*/g, blank);
  const ranges: JsxRange[] = [];
  for (const match of code.matchAll(/<\/?([A-Za-z][\w.]*)(?=[\s/>])/g)) {
    const at = match.index;
    const closing = match[0][1] === "/";
    const end = at + match[0].length;
    // "a<b " is a comparison; "<b>" and "</b>" are not.
    if (!closing && code[end] !== ">" && /[\w$)\]]/.test(code[at - 1] ?? "")) continue;
    ranges.push({ kind: "tag", start: end - match[1]!.length, end });
    if (!closing) addAttributes(code, end, ranges);
  }
  return ranges;
}

function addAttributes(code: string, from: number, ranges: JsxRange[]) {
  let depth = 0;
  for (let i = from; i < code.length; i++) {
    const char = code[i]!;
    if (char === "{") depth++;
    else if (char === "}") depth--;
    else if (depth > 0) continue;
    else if (char === ">" || char === "<" || char === ";") return;
    else if (char === '"' || char === "'") {
      const close = code.indexOf(char, i + 1);
      if (close === -1) return;
      i = close;
    } else if (/[A-Za-z]/.test(char)) {
      const name = /^[\w:-]+/.exec(code.slice(i, i + 64))![0];
      ranges.push({ kind: "attribute", start: i, end: i + name.length });
      i += name.length - 1;
    }
  }
}

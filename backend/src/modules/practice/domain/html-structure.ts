/**
 * Tag-balance check for learner HTML. Browsers (and the DOM parser the validator uses)
 * silently repair unclosed and misnested tags, so this scans the source itself and
 * reports the mistakes with line numbers. Elements whose end tag HTML lets you omit
 * (li, p, td, …) are closed implicitly, as a browser would. Pure and linear.
 */

export interface StructureProblem {
  line: number;
  message: string;
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);
const OPTIONAL_END = new Set(["html", "head", "body", "li", "p", "dt", "dd", "option", "optgroup", "thead", "tbody", "tfoot", "tr", "td", "th", "colgroup"]);
/** Opening one of these closes an open <p>, as in the HTML parsing rules. */
const CLOSES_P = new Set([
  "address", "article", "aside", "blockquote", "details", "div", "dl", "fieldset", "figcaption", "figure", "footer", "form",
  "h1", "h2", "h3", "h4", "h5", "h6", "header", "hgroup", "hr", "main", "menu", "nav", "ol", "p", "pre", "section", "table", "ul",
]);
/** Opening the key closes an open element of these names (innermost open one only). */
const IMPLICIT_CLOSE: Record<string, ReadonlySet<string>> = {
  li: new Set(["li"]),
  dt: new Set(["dt", "dd"]),
  dd: new Set(["dt", "dd"]),
  option: new Set(["option"]),
  tr: new Set(["tr", "td", "th"]),
  td: new Set(["td", "th"]),
  th: new Set(["td", "th"]),
  tbody: new Set(["thead", "tbody", "tr", "td", "th"]),
  tfoot: new Set(["thead", "tbody", "tr", "td", "th"]),
};
const MAX_PROBLEMS = 5;

interface OpenElement {
  name: string;
  line: number;
}

/** Index just after the `>` that ends a tag starting at `from`, skipping quoted attribute values; -1 if none. */
function tagEnd(html: string, from: number): number {
  let quote: string | null = null;
  for (let i = from; i < html.length; i++) {
    const ch = html[i]!;
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === ">") return i + 1;
  }
  return -1;
}

export function checkHtmlStructure(html: string): StructureProblem[] {
  const problems: StructureProblem[] = [];
  const stack: OpenElement[] = [];
  const lineStarts: number[] = [0];
  for (let i = 0; i < html.length; i++) if (html[i] === "\n") lineStarts.push(i + 1);
  const lineOf = (index: number) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid]! <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  const report = (index: number, message: string) => {
    if (problems.length < MAX_PROBLEMS) problems.push({ line: lineOf(index), message });
  };
  const closeImplicitly = (names: ReadonlySet<string>) => {
    const top = stack.at(-1);
    if (top && names.has(top.name)) stack.pop();
  };

  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) break;
    if (html.startsWith("<!--", lt)) {
      const end = html.indexOf("-->", lt + 4);
      if (end === -1) {
        report(lt, "A comment <!-- is never closed with -->");
        break;
      }
      i = end + 3;
      continue;
    }
    if (html.startsWith("<!", lt) || html.startsWith("<?", lt)) {
      const end = html.indexOf(">", lt);
      i = end === -1 ? html.length : end + 1;
      continue;
    }
    const closing = html[lt + 1] === "/";
    const nameMatch = /^[a-zA-Z][a-zA-Z0-9-]*/.exec(html.slice(lt + (closing ? 2 : 1), lt + (closing ? 2 : 1) + 64));
    if (!nameMatch) {
      // A literal "<" in text (e.g. "a < b"): not a tag.
      i = lt + 1;
      continue;
    }
    const name = nameMatch[0].toLowerCase();
    const end = tagEnd(html, lt + 1);
    if (end === -1) {
      report(lt, `The tag <${closing ? "/" : ""}${name} is missing its closing >`);
      break;
    }

    if (closing) {
      i = end;
      if (VOID.has(name)) {
        report(lt, `<${name}> is a void element: it has no closing tag </${name}>`);
        continue;
      }
      let match = -1;
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s]!.name === name) {
          match = s;
          break;
        }
      }
      if (match === -1) {
        report(lt, `</${name}> has no matching <${name}> opening tag`);
        continue;
      }
      for (let s = stack.length - 1; s > match; s--) {
        const open = stack[s]!;
        if (!OPTIONAL_END.has(open.name)) report(lt, `<${open.name}> (line ${open.line}) must be closed before </${name}>`);
      }
      stack.length = match;
      continue;
    }

    const selfClosing = html[end - 2] === "/";
    i = end;
    if (VOID.has(name)) continue;
    if (selfClosing) {
      // Inside SVG or MathML, <path /> and friends really are self-closing.
      if (name === "svg" || name === "math" || stack.some((open) => open.name === "svg" || open.name === "math")) continue;
      report(lt, `<${name} /> does not close a <${name}>: write <${name}></${name}>`);
      continue;
    }
    if (RAW_TEXT.has(name)) {
      const closeAt = html.toLowerCase().indexOf(`</${name}`, end);
      if (closeAt === -1) {
        report(lt, `<${name}> is never closed`);
        break;
      }
      const closeEnd = tagEnd(html, closeAt + 1);
      i = closeEnd === -1 ? html.length : closeEnd;
      continue;
    }
    if (CLOSES_P.has(name)) closeImplicitly(new Set(["p"]));
    const implicit = IMPLICIT_CLOSE[name];
    if (implicit) closeImplicitly(implicit);
    stack.push({ name, line: lineOf(lt) });
  }

  for (const open of stack) {
    if (!OPTIONAL_END.has(open.name)) report(html.length, `<${open.name}> opened on line ${open.line} is never closed`);
  }
  // Problems found at the end of input belong to the element's own line.
  return problems.map((p) => {
    const opened = /opened on line (\d+)/.exec(p.message);
    return opened ? { line: Number(opened[1]), message: p.message } : p;
  });
}

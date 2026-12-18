/**
 * Removes what is not code from JavaScript source, so a source check cannot be satisfied
 * (or broken) by a comment or a string: comments become a space, string and regular
 * expression contents are dropped, template literals keep their backticks and the code
 * inside ${…}. A light scanner, not a parser: syntax errors are reported by the sandbox.
 */
export function codeOnly(source: string): string {
  let out = "";
  let i = 0;
  /** Brace depth at which each open template literal expression ends. */
  const templates: number[] = [];
  let depth = 0;

  const skipQuoted = (quote: string) => {
    i++;
    while (i < source.length && source[i] !== quote && source[i] !== "\n") i += source[i] === "\\" ? 2 : 1;
    i++;
  };
  const skipRegex = () => {
    let inClass = false;
    i++;
    while (i < source.length && source[i] !== "\n" && (inClass || source[i] !== "/")) {
      if (source[i] === "\\") i++;
      else if (source[i] === "[") inClass = true;
      else if (source[i] === "]") inClass = false;
      i++;
    }
    i++;
    while (/[a-z]/i.test(source[i] ?? "")) i++;
  };
  /** Skips literal template text up to the closing backtick or the next ${. */
  const templateText = () => {
    while (i < source.length) {
      if (source[i] === "\\") i += 2;
      else if (source[i] === "`") {
        out += "`";
        i++;
        return;
      } else if (source[i] === "$" && source[i + 1] === "{") {
        out += "${";
        i += 2;
        templates.push(depth);
        depth++;
        return;
      } else i++;
    }
  };

  while (i < source.length) {
    const char = source[i]!;
    if (char === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i++;
    } else if (char === "/" && source[i + 1] === "*") {
      const end = source.indexOf("*/", i + 2);
      i = end === -1 ? source.length : end + 2;
      out += " ";
    } else if (char === '"' || char === "'") {
      out += char + char;
      skipQuoted(char);
    } else if (char === "`") {
      out += "`";
      i++;
      templateText();
    } else if (char === "/" && /(^|[(,=:[!&|?{};+\-*%~^<>]|\b(return|typeof|case|in|of))\s*$/.test(out.slice(-40))) {
      out += "/r/";
      skipRegex();
    } else {
      out += char;
      i++;
      if (char === "{") depth++;
      else if (char === "}") {
        depth--;
        if (templates.at(-1) === depth) {
          templates.pop();
          templateText();
        }
      }
    }
  }
  return out;
}

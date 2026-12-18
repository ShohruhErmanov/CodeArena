import { describe, expect, it } from "vitest";
import { guardLoops, LOOP_GUARD } from "./loopGuard";

/** Runs guarded code with a guard that gives up after `limit` iterations. */
function runGuarded(code: string, limit = 1000): unknown {
  let calls = 0;
  const guard = () => {
    if (++calls > limit) throw new Error("stopped");
    return true;
  };
  return new Function(LOOP_GUARD, guardLoops(code))(guard);
}

describe("guardLoops", () => {
  it.each([
    "while (true) {}",
    "for (;;) {}",
    "for (let i = 0; ; i++) {}",
    "for (let i = 0; i >= 0; i += 0) {}",
    "let i = 0; do { i++; } while (i > 0);",
    "while(1);",
    "for (let s = ';('; s !== 'x'; ) {}",
    "const f = `${(() => { return 1; })()}`; while (/[)]/.test(')')) {}",
  ])("stops %s", (code) => {
    expect(() => runGuarded(code)).toThrow("stopped");
  });

  it("does not change what ordinary code does", () => {
    const code = `
      let total = 0;
      for (let i = 1, n = [1, 2, 3].length; i <= n; i++) total += i;
      for (const x of [10, 20]) total += x;
      for (const key in { a: 1 }) total += key.length;
      let k = 3;
      while (k --> 0) total += 1;
      do { total += 100; } while (total < 200);
      const text = "while (true) for (;;)"; // while (true)
      const api = { while: (a) => a, for: (a) => a };
      return [total, text, api.while(1), \`for (;;) \${[1, 2].map((x) => { for (let j = 0; j < 1; j++) x++; return x; })}\`, 10 / 2 / 5];`;
    expect(runGuarded(code)).toEqual(new Function(code)());
  });

  it("keeps line numbers and code without loops", () => {
    const code = "const a = 1;\nwhile (a < 1) {}\nfor (;;) break;\n";
    expect(guardLoops(code).split("\n")).toHaveLength(code.split("\n").length);
    expect(guardLoops("const forward = 1; whiles(1);")).toBe("const forward = 1; whiles(1);");
  });

  it("survives unfinished code", () => {
    const code = "for (let i = 0; i < `a${[1].map((x) => { while (x) { x--; } })}`.length; i++) { /* x */ 'y' }";
    for (let i = 0; i <= code.length; i++) expect(() => guardLoops(code.slice(0, i))).not.toThrow();
  });
});

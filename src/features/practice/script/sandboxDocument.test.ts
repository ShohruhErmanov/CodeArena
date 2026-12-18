import { describe, expect, it } from "vitest";
import { appendEntry, buildScriptDocument, readPreviewMessage, type ConsoleEntry } from "./sandboxDocument";

const page = '<!DOCTYPE html><html><head><title>t</title><script src="app.js" defer></script></head><body><p>x</p></body></html>';
const build = (over: Partial<Parameters<typeof buildScriptDocument>[0]>) => buildScriptDocument({ environment: "JS_DOM", html: page, css: "", js: "", run: 7, storage: {}, ...over });

describe("buildScriptDocument", () => {
  it("forbids every network request in both environments", () => {
    for (const environment of ["JS_DOM", "JS_CONSOLE"] as const) {
      const doc = build({ environment });
      const csp = /Content-Security-Policy" content="([^"]+)"/.exec(doc)![1]!;
      expect(csp).toContain("default-src 'none'");
      expect(csp).not.toMatch(/connect-src|https?:|\*|unsafe-eval/);
      expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(doc.indexOf("<script"));
    }
  });

  it("runs the code after the page, in place of app.js, with guarded loops", () => {
    const doc = build({ js: "while (true) {}" });
    expect(doc).not.toContain('src="app.js"');
    expect(doc.indexOf("while (__codearenaLoop(), true)")).toBeGreaterThan(doc.indexOf("<p>x</p>"));
    expect(doc.trimEnd().endsWith("</script></body></html>")).toBe(true);
  });

  it("never lets code or stored data close the script element", () => {
    const evil = "</script><script>parent.hacked()</script>";
    for (const environment of ["JS_DOM", "JS_CONSOLE"] as const) expect(build({ environment, js: `"${evil}"`, storage: { a: evil } })).not.toContain(evil);
  });

  it("puts the learner's code on line 2 of the worker, after a one-line runtime", () => {
    const doc = build({ environment: "JS_CONSOLE", js: "MARKER" });
    const source = JSON.parse(/new Blob\(\[(".*?[^\\]")\], \{/s.exec(doc)![1]!) as string;
    expect(source.split("\n")[1]).toBe("MARKER");
    expect(() => new Function(source)).not.toThrow();
  });
});

describe("readPreviewMessage", () => {
  const entry = { codearena: 7, kind: "entry", level: "log", text: "hi", line: 3 };
  it("reads entries of the current run only", () => {
    expect(readPreviewMessage(entry, 7)).toEqual({ kind: "entry", entry: { level: "log", text: "hi", line: 3 } });
    expect(readPreviewMessage(entry, 8)).toBeNull();
  });
  it("rejects or trims anything unexpected", () => {
    for (const data of [null, "x", 1, {}, { ...entry, level: "boss" }, { ...entry, kind: "submit" }, { codearena: 7, kind: "storage", items: null }]) expect(readPreviewMessage(data, 7)).toBeNull();
    expect(readPreviewMessage({ ...entry, text: "x".repeat(9999), line: -1 }, 7)).toMatchObject({ entry: { line: null, text: "x".repeat(2000) } });
    expect(readPreviewMessage({ codearena: 7, kind: "storage", items: { a: "1", b: 2 } }, 7)).toEqual({ kind: "storage", items: { a: "1" } });
    expect(readPreviewMessage({ codearena: 7, kind: "storage", items: { a: "x".repeat(100_001) } }, 7)).toBeNull();
  });
  it("keeps the console bounded", () => {
    let entries: readonly ConsoleEntry[] = [];
    for (let i = 0; i < 1000; i++) entries = appendEntry(entries, { level: "log", text: String(i), line: null });
    expect(entries.length).toBeLessThanOrEqual(301);
  });
});

import { describe, expect, it } from "vitest";
import harness from "../../../../backend/src/modules/practice/react/react-harness.ts?raw";
import { compileJsx, type CompileResult } from "./compileJsx";
import { loadLibraries, usesRouter } from "./libraries";
import { buildReactDocument, readTitle } from "./reactDocument";
import preview from "./reactDocument.ts?raw";

/** The part of jsdom used here: the package has no type definitions of its own. */
interface Jsdom {
  JSDOM: new (html: string, options: { runScripts: "dangerously"; url: string; virtualConsole: object; beforeParse: (window: Window) => void }) => { window: Window };
  VirtualConsole: new () => object;
}
const { JSDOM, VirtualConsole } = (await import("jsdom" as string)) as Jsdom;

const PAGE = '<!DOCTYPE html><html><head><title>Page</title></head><body><div id="root"></div><script type="application/json" id="api">{"/api/x":{"name":"Ali"}}</script></body></html>';

type Compiled = Extract<CompileResult, { ok: true }>;
const compiled = (code: string) => {
  const result = compileJsx(code);
  if (!result.ok) throw new Error(result.message);
  return result as Compiled;
};
const build = async (code: string, over: Partial<Parameters<typeof buildReactDocument>[0]> = {}) =>
  buildReactDocument({ html: PAGE, css: "", compiled: compiled(code), libraries: await loadLibraries(usesRouter(code)), run: 3, storage: {}, ...over });

/** Runs the preview document as the iframe would, without its isolation, and collects its messages. */
async function show(code: string, over: Partial<Parameters<typeof buildReactDocument>[0]> = {}, wait = 50) {
  const messages: Array<Record<string, unknown>> = [];
  const dom = new JSDOM(await build(code, over), {
    runScripts: "dangerously",
    // jsdom names every inline script after the page and ignores sourceURL, which browsers use for App.jsx.
    url: "https://preview.test/App.jsx",
    virtualConsole: new VirtualConsole(),
    beforeParse: (window) => window.addEventListener("message", (event) => messages.push(event.data as Record<string, unknown>)),
  });
  await new Promise((resolve) => setTimeout(resolve, wait));
  return { document: dom.window.document, messages, close: () => dom.window.close() };
}

describe("compileJsx", () => {
  it("reports the line of a syntax error", () => {
    expect(compileJsx("export default function App() {\n  return <div>;\n}")).toMatchObject({ ok: false, line: 2 });
  });

  it("maps compiled lines back to the learner's lines", () => {
    const { code, lines } = compiled('import { useState } from "react";\n\nexport default function App() {\n  const [a] = useState(1);\n  boom();\n  return <p>{a}</p>;\n}');
    const index = code.split("\n").findIndex((line) => line.includes("boom()"));
    expect(lines[index]![0]![1]).toBe(5);
  });
});

describe("buildReactDocument", () => {
  it("forbids every network request before any script runs", async () => {
    const doc = await build("export default function App() { return null; }");
    const csp = /Content-Security-Policy" content="([^"]+)"/.exec(doc)![1]!;
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toMatch(/connect-src|https?:|\*|unsafe-eval/);
    expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(doc.indexOf("<script"));
  });

  it("never lets code or stored data close a script element", async () => {
    const evil = "</script><script>parent.hacked()</script>";
    expect(await build(`const x = ${JSON.stringify(evil)};\nexport default function App() { return x; }`, { storage: { a: evil } })).not.toContain(evil);
  });

  it("guards the learner's loops, and includes the router only when it is imported", async () => {
    const doc = await build("export default function App() { while (true) {} }");
    expect(doc).toContain("while (__codearenaLoop(), true)");
    expect(doc).not.toContain('add("react-router"');
    expect(await build('import { Link } from "react-router";\nexport default function App() { return <Link to="/" />; }')).toContain('add("react-router"');
  });
});

describe("the preview page", () => {
  it("renders App, answers fetch from the page's data and reports the title", async () => {
    const code = `import { useEffect, useState } from "react";
export default function App() {
  const [name, setName] = useState("…");
  useEffect(() => { document.title = "Ready"; fetch("/api/x").then((r) => r.json()).then((data) => setName(data.name)); }, []);
  return <h1>{name}</h1>;
}`;
    const { document, messages, close } = await show(code, {}, 600);
    expect(document.querySelector("h1")!.textContent).toBe("Ali");
    expect(messages.map((m) => readTitle(m, 3)).filter(Boolean)).toContain("Ready");
    close();
  });

  it("does not mount twice when the code starts the app itself", async () => {
    const { document, close } = await show('import { createRoot } from "react-dom/client";\nfunction App() { return <p>own</p>; }\ncreateRoot(document.getElementById("root")).render(<App />);');
    expect(document.querySelectorAll("p")).toHaveLength(1);
    close();
  });

  it("keeps the router's address in memory", async () => {
    const { document, close } = await show('import { BrowserRouter, Link, Route, Routes } from "react-router";\nexport default function App() { return <BrowserRouter><Link to="/b">go</Link><Routes><Route path="/" element={<i>A</i>} /><Route path="/b" element={<i>B</i>} /></Routes></BrowserRouter>; }');
    expect(document.querySelector("i")!.textContent).toBe("A");
    document.querySelector("a")!.click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.querySelector("i")!.textContent).toBe("B");
    close();
  });

  it.each([
    ["an unknown import", 'import x from "lodash";\nexport default function App() { return x; }', /Cannot import "lodash" here/],
    ["a missing export", "function App() { return null; }", /Export your component/],
    ["an error while rendering", "export default function App() {\n  const user = null;\n  return <p>{user.name}</p>;\n}", /Cannot read properties of null/],
  ])("shows %s in the console", async (_name, code, expected) => {
    const { messages, close } = await show(code);
    const entry = messages.find((m) => m.level === "uncaught");
    expect(entry?.text).toMatch(expected);
    if (code.includes("user.name")) expect(entry?.line).toBe(3);
    close();
  });
});

describe("the rules shared with the server's grader", () => {
  it("keeps the same importable names, messages and delay", () => {
    for (const shared of ["here: only react, react-dom and react-router are available", "Export your component: export default function App() { … }", "API_DELAY_MS = 300"]) {
      expect(harness).toContain(shared);
      expect(preview).toContain(shared);
    }
  });
});

describe("readTitle", () => {
  it("reads a bounded title of the current run only", () => {
    expect(readTitle({ codearena: 3, kind: "title", title: "x".repeat(500) }, 3)).toHaveLength(200);
    for (const data of [null, "x", { codearena: 4, kind: "title", title: "a" }, { codearena: 3, kind: "title", title: 5 }]) expect(readTitle(data, 3)).toBeNull();
  });
});

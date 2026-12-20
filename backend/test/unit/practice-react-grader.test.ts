import { describe, expect, it } from "vitest";
import { reactPage, run, source, steps } from "../../prisma/seed-data/practice/types.js";
import { reactProgram } from "../../src/modules/practice/react/react-grader.js";
import { gradeReactLocally } from "./react-local-runner.js";

const html = reactPage("Test", { "/api/items": [{ id: 1, name: "One" }], "/api/broken": { $status: 500 }, "/api/down": { $offline: true } });
const meta = (id: string) => ({ id, label: id, hint: `hint ${id}` });
/** Grades `code` with one hidden case and returns the message of that check, or null when it passed. */
async function judge(code: string, body: string, expected: Parameters<typeof steps>[1], before?: string) {
  const [own, runs] = await gradeReactLocally([run(meta("own"), steps(body, expected, before))], { code, html });
  return { own: own!.passed ? null : own!.message, runs: runs!.passed ? null : runs!.message };
}
const ok = { own: null, runs: null };

describe.concurrent("React harness", { timeout: 30_000 }, () => {
  it("renders the default export and follows events, state and effects", async ({ expect }) => {
    const code = `import { useState, useEffect } from "react";
export default function App() {
  const [count, setCount] = useState(0);
  useEffect(() => { document.title = "Count " + count; }, [count]);
  return <button onClick={() => setCount((c) => c + 1)}>{count}</button>;
}`;
    expect(await judge(code, `const first = t.text("button"); await t.click("button"); await t.click("button"); return [first, t.text("button"), t.title()];`, ["0", "2", "Count 2"])).toEqual(ok);
  });

  it("types into controlled fields, chooses options, ticks boxes and submits forms", async ({ expect }) => {
    const code = `import { useState } from "react";
export default function App() {
  const [f, setF] = useState({ name: "", course: "a", ok: false });
  const [sent, setSent] = useState("");
  const change = (e) => setF((p) => ({ ...p, [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  return <form onSubmit={(e) => { e.preventDefault(); setSent(JSON.stringify(f)); }}>
    <input name="name" value={f.name} onChange={change} />
    <select name="course" value={f.course} onChange={change}><option value="a">A</option><option value="b">B</option></select>
    <input type="checkbox" name="ok" checked={f.ok} onChange={change} />
    <button>Send</button><p>{sent}</p></form>;
}`;
    expect(await judge(code, `await t.type("[name=name]", "Ali"); await t.choose("select", "b"); await t.click("[name=ok]"); await t.press("Send"); return [JSON.parse(t.text("p")), t.value("[name=name]"), t.checked("[name=ok]")];`, [{ name: "Ali", course: "b", ok: true }, "Ali", true])).toEqual(ok);
  });

  it("renders single components with other props, and runs custom hooks", async ({ expect }) => {
    const code = `import { useState } from "react";
function Card({ title, children }) { return <h2>{title}{children}</h2>; }
export function useToggle(first) { const [on, setOn] = useState(first); return [on, () => setOn((v) => !v)]; }
export default function App() { return <Card title="x" />; }`;
    expect(await judge(code, `await t.render("Card", { title: "A" }); const a = t.text("h2"); await t.render("Card", { title: "B", children: "!" }); const b = t.text("h2"); const h = await t.hook("useToggle", true); const before = h.current[0]; await h.run((v) => v[1]()); return [a, b, before, h.current[0]];`, ["A", "B!", true, false])).toEqual(ok);
    expect((await judge(code, `await t.render("Missing"); return 1;`, 1)).own).toBe("Your code stopped with an error: Error: App.jsx has no component or function named Missing");
  });

  it("answers fetch from the page, with a delay, failures and recorded requests", async ({ expect }) => {
    const code = `import { useEffect, useState } from "react";
export default function App() {
  const [state, setState] = useState("loading");
  useEffect(() => { (async () => { try { const r = await fetch("/api/items"); if (!r.ok) throw new Error("HTTP " + r.status); setState((await r.json()).map((i) => i.name).join()); } catch (e) { setState(e.message); } })(); }, []);
  return <p>{state}</p>;
}`;
    const body = `const first = t.text("p"); await t.tick(1000); return [first, t.text("p"), t.requests().length];`;
    expect(await judge(code, body, ["loading", "One", 1])).toEqual(ok);
    expect(await judge(code, body, ["loading", "HTTP 500", 1], `apiRoutes["/api/items"] = { $status: 500 };`)).toEqual(ok);
    expect(await judge(code, body, ["loading", "Failed to fetch", 1], `apiRoutes["/api/items"] = { $offline: true };`)).toEqual(ok);
  });

  it("runs intervals on a virtual clock and cleans up on unmount", async ({ expect }) => {
    const code = `import { useEffect, useState } from "react";
export default function App() { const [s, setS] = useState(0); useEffect(() => { const id = setInterval(() => { console.log("tick"); setS((v) => v + 1); }, 1000); return () => clearInterval(id); }, []); return <p>{s}</p>; }`;
    expect(await judge(code, `await t.tick(3000); const seen = t.text("p"); await t.unmount(); t.clear(); await t.tick(5000); return [seen, t.output().length];`, ["3", 0])).toEqual(ok);
  });

  it("supports the router under both package names and a starting address", async ({ expect }) => {
    for (const name of ["react-router", "react-router-dom"]) {
      const code = `import { BrowserRouter, Routes, Route, Link, useParams } from "${name}";
function Item() { const { id } = useParams(); return <h1>Item {id}</h1>; }
export default function App() { return <BrowserRouter><Link to="/item/7">Seven</Link><Routes><Route path="/" element={<h1>Home</h1>} /><Route path="/item/:id" element={<Item />} /></Routes></BrowserRouter>; }`;
      expect(await judge(code, `const a = t.text("h1"); await t.press("Seven"); return [a, t.text("h1"), t.path()];`, ["Home", "Item 7", "/item/7"])).toEqual(ok);
      expect(await judge(code, `return t.text("h1");`, "Item 3", `history.replaceState(null, "", "/item/3");`)).toEqual(ok);
    }
  });

  it("lets the code create its own root", async ({ expect }) => {
    const code = `import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")).render(<p>Hi</p>);`;
    expect(await judge(code, `return [t.text("#root p"), t.selfMounted()];`, ["Hi", true])).toEqual(ok);
  });

  it("collects React's warnings", async ({ expect }) => {
    const code = `export default function App() { return <ul>{["a", "b"].map((x) => <li>{x}</li>)}</ul>; }`;
    expect(await judge(code, `return t.warnings().some((line) => line.includes('unique "key" prop'));`, true)).toEqual(ok);
  });

  it("explains syntax errors, crashes and missing exports with the learner's line", async ({ expect }) => {
    expect((await judge("export default function App() {\n\n  return <div><p></div>;\n}", "return 1;", 1)).runs).toMatch(/^Your code has a syntax error \(line 3\): JSX element 'p' has no corresponding closing tag/);
    expect((await judge("// one\n\n// three\nexport default function App() {\n\n  const user = null;\n\n  return <p>{user.name}</p>;\n}", "return 1;", 1)).runs).toMatch(/^Your code stopped with an error \(line 8\): TypeError: Cannot read properties of null/);
    expect((await judge("function App() { return null; }", "return 1;", 1)).runs).toMatch(/Export your component/);
    expect((await judge('import _ from "lodash";\nexport default function App() { return _.x; }', "return 1;", 1)).runs).toMatch(/Cannot import "lodash" here/);
  });

  it("stops endless loops and endless re-renders", async ({ expect }) => {
    expect((await judge("export default function App() { while (true) {} }", "return 1;", 1)).runs).toMatch(/^Your code did not finish/);
    expect((await judge(`import { useState } from "react";\nexport default function App() { const [n, setN] = useState(0); setN(n + 1); return n; }`, "return 1;", 1)).runs).toMatch(/Too many re-renders/);
    expect((await judge(`import { useState, useEffect } from "react";\nexport default function App() { const [n, setN] = useState(0); useEffect(() => { setN(n + 1); }); return n; }`, "return 1;", 1)).runs).toMatch(/did not finish|Maximum update depth/);
  });

  it("sees code between JSX tags in source checks", async ({ expect }) => {
    const code = `export default function App() { const a = [1]; return <ul><li>Don't</li>{a.map((x) => <li key={x}>{x}</li>)}<br /></ul>; } /* useState */`;
    const results = await gradeReactLocally([run(meta("own"), steps("return 1;", 1)), source(meta("map"), { uses: ["\\.map\\(", "key=\\{"] }), source(meta("state"), { uses: ["useState"] })], { code, html });
    expect(results.map((r) => r.passed)).toEqual([true, true, false, true]);
  });
});

describe("the sandbox job", () => {
  it("never contains expected values, labels or hints", () => {
    const { input, mounts } = reactProgram([run(meta("own"), steps("return t.text('p');", "SECRET"))], { code: "x", html }, "user");
    expect(JSON.stringify(input)).not.toMatch(/SECRET|hint|label|expect/);
    expect(mounts!.every((m) => m.target.startsWith("/opt/judge/"))).toBe(true);
  });
});

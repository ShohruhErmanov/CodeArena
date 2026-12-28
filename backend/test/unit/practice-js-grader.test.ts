import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES } from "../../prisma/seed-data/practice/index.js";
import { hidden, run, shown, source, steps } from "../../prisma/seed-data/practice/types.js";
import { CheckDefinitionError, JS_RUNS_CHECK_ID, parseChecks, publicRequirements, type Check } from "../../src/modules/practice/domain/checks.js";
import { codeOnly } from "../../src/modules/practice/domain/js-source.js";
import { gradeJavaScript, jsProgram, readReport } from "../../src/modules/practice/javascript/js-grader.js";
import { jsdomMounts, librariesRoot, SANDBOX_LIBRARIES } from "../../src/modules/practice/javascript/sandbox-libraries.js";
import { localizeDetail, outcomesText } from "../../src/modules/practice/practice-i18n.js";
import { gradeLocally } from "./js-local-runner.js";

const meta = (id: string) => ({ id, label: `Label ${id}`, hint: `Hint ${id}` });
const add: Check[] = [run(meta("add"), shown("add(2, 3)", 5), hidden("add(40, 2)", 42))];
const grade = (checks: Check[], code: string, html: string | null = null) => gradeLocally(checks, { code, html });
const challenge = (code: string) => {
  const found = PRACTICE_CHALLENGES.find((c) => c.code === code)!;
  return { checks: parseChecks(found.checks), html: found.starterHtml === "" ? null : found.starterHtml };
};
const byId = (results: Awaited<ReturnType<typeof grade>>) => Object.fromEntries(results.map((r) => [r.id, r]));

describe("sandbox input", () => {
  it("never contains expected values, labels, hints or the user", () => {
    const checks = [run(meta("secret"), { run: "return 1;", expect: "EXPECTED-VALUE", show: "SHOWN-TEXT" })];
    const program = jsProgram(checks, { code: "let a;", html: null }, "USER-ID");
    const text = JSON.stringify(program.input);
    for (const word of ["EXPECTED-VALUE", "SHOWN-TEXT", "Label", "Hint", "USER-ID"]) expect(text).not.toContain(word);
  });

  it("mounts one file with jsdom and its dependencies, only for challenges with a page", () => {
    expect(jsProgram(add, { code: "", html: null }, "u").mounts).toBeUndefined();
    const { mounts, limits } = jsProgram(add, { code: "", html: "<p></p>" }, "u");
    expect(mounts).toEqual(jsdomMounts());
    expect(limits).toEqual({ memoryMb: 256, cpus: 1 });
    expect(mounts!.map((m) => m.target)).toEqual([`${SANDBOX_LIBRARIES}/libraries.pack`]);

    const pack = readFileSync(mounts![0]!.source);
    const headLength = pack.readUInt32LE(0);
    const index = JSON.parse(pack.subarray(4, 4 + headLength).toString("utf8")) as Record<string, [number, number]>;
    const files = Object.keys(index);
    expect(files.every((file) => /^node_modules\/.+\.(js|cjs|mjs|json|css)$/.test(file))).toBe(true);
    expect(files.some((file) => /^node_modules\/(@prisma|prisma|@nestjs|pg)\//.test(file))).toBe(false);
    // The contents are the installed files, unchanged.
    for (const file of ["node_modules/jsdom/package.json", "node_modules/jsdom/lib/api.js", files.at(-1)!]) {
      const [offset, length] = index[file]!;
      expect(pack.subarray(4 + headLength + offset, 4 + headLength + offset + length).equals(readFileSync(path.join(librariesRoot(), file)))).toBe(true);
    }
  });

  it("shows clients only ids and labels", () => {
    expect(publicRequirements(add)).toEqual([
      { id: "add", label: "Label add" },
      { id: JS_RUNS_CHECK_ID, label: "The code runs without syntax or runtime errors" },
    ]);
  });
});

describe("grading", () => {
  it("passes correct behaviour and quotes only visible cases on failure", async () => {
    expect((await grade(add, "const add = (a, b) => a + b;")).every((r) => r.passed)).toBe(true);
    expect(byId(await grade(add, "const add = (a, b) => a - b;")).add).toMatchObject({ passed: false, message: "add(2, 3) should give 5, but your code gave -1." });
    // A hardcoded answer passes the visible case and fails the hidden one, which is not revealed.
    expect(byId(await grade(add, "const add = () => 5;")).add).toMatchObject({ passed: false, message: "Hint add" });
  });

  it("says that an output line is missing instead of quoting null", async () => {
    const { checks } = challenge("js-first-output");
    const year = byId(await grade(checks, 'console.log("Salom!");')).year!.message!;
    expect(year).toBe('Line 2 is missing. It should be "2026".');
    expect(localizeDetail("uz", year)).toBe('2-qator yoʻq. U "2026" boʻlishi kerak.');
    expect(localizeDetail("ru", year)).toBe('Строка 2 отсутствует. Должно быть "2026".');
  });

  it("reports syntax errors with their line and checks nothing else", async () => {
    const results = byId(await grade(add, "const a = 1;\nfunction add( {\n"));
    expect(results[JS_RUNS_CHECK_ID]!.message).toMatch(/^Your code has a syntax error \(line \d\): SyntaxError: /);
    expect(results.add!.message).toBe("Not checked: first make the code run without errors.");
  });

  it("reports runtime errors with their line", async () => {
    const results = byId(await grade(add, "const a = 1;\na.b.c();"));
    expect(results[JS_RUNS_CHECK_ID]!.message).toMatch(/^Your code stopped with an error \(line 2\): TypeError: /);
    expect(byId(await grade(add, "let x;")).add!.message).toBe("Your code stopped with an error: ReferenceError: add is not defined");
  });

  it("stops endless loops while loading and while checking", async () => {
    const limit = /^Your code did not finish within the time and memory limits/;
    expect(byId(await grade(add, "while (true) {}"))[JS_RUNS_CHECK_ID]!.message).toMatch(limit);
    const checks = [run(meta("loop"), hidden("add(1, 1)", 2)), run(meta("later"), hidden("1", 1))];
    const results = byId(await grade(checks, "function add() { for (;;) {} }"));
    expect(results.loop!.message).toMatch(limit);
    expect(results.later!.passed).toBe(false);
  });

  it("stops endless timers and promises that never settle", async () => {
    const pending = [run(meta("p"), steps("return await load();", 1))];
    expect(byId(await grade(pending, "const load = () => new Promise(() => {});")).p!.message).toMatch(/^The code waits for a promise/);
    expect(byId(await grade(pending, "const load = () => new Promise(() => { setInterval(() => {}, 1); });")).p!.message).toMatch(/^The code waits for a promise/);
  }, 20_000);

  it("gives each case a fresh world and a simulated clock", async () => {
    const checks = [
      run(meta("fresh"), steps("return ++count;", 1), steps("return ++count;", 1)),
      run(meta("clock"), steps("let n = 0; setInterval(() => n++, 1000); await t.tick(3500); return n;", 3), steps("return await new Promise((r) => setTimeout(() => r('late'), 60000));", "late")),
    ];
    expect((await grade(checks, "let count = 0;")).filter((r) => !r.passed)).toEqual([]);
  });

  it("gives submitted code no access to Node", { timeout: 30_000 }, async () => {
    const checks = [run(meta("globals"), steps("return [typeof process, typeof require, typeof fetch, typeof module];", ["undefined", "undefined", "undefined", "undefined"]))];
    expect((await grade(checks, "")).filter((r) => !r.passed)).toEqual([]);
    expect((await grade(checks, "", "<p></p>")).filter((r) => !r.passed)).toEqual([]);
  });

  it("reports an error thrown inside an event listener", async () => {
    const checks = [run(meta("click"), steps('t.click("#a"); return t.text("#a");', "done"))];
    const results = byId(await grade(checks, 'document.querySelector("#a").addEventListener("click", () => {\n  missing();\n});', '<button id="a">go</button>'));
    expect(results.click!.message).toBe("Your code stopped with an error (line 2): ReferenceError: missing is not defined");
  });

  it("uses the challenge's page, and names an element that was removed", async () => {
    const { checks, html } = challenge("js-theme-toggle");
    const results = await grade(checks, "document.body.innerHTML = '';", html);
    expect(results.find((r) => r.id === "on")!.message).toBe("The page has no element that matches #theme");
  });

  it("waits for DOMContentLoaded handlers", async () => {
    const checks = [run(meta("ready"), steps('return t.text("#a");', "ready"))];
    const code = 'document.addEventListener("DOMContentLoaded", () => { document.querySelector("#a").textContent = "ready"; });';
    expect(byId(await grade(checks, code, '<p id="a"></p>')).ready!.passed).toBe(true);
  });

  it("rejects typical shortcuts", async () => {
    const cases: Array<[code: string, solution: string, failing: string]> = [
      ["js-order-total", "const price = 120000, count = 2, discountPercent = 10;\nconst total = 240000, discount = 24000, finalPrice = 216000, boxesLeft = 3;", "calculated"],
      ["js-multiplication-table", 'function printTable() { for (let i = 1; i <= 10; i++) console.log("5 x " + i + " = " + 5 * i); }', "any"],
      ["js-sum-range", "function sumTo() { return 5050; }\nfunction sumEven() { return 30; } // for (;;)", "sum"],
      ["js-sum-range", "const sumTo = (n) => (n * (n + 1)) / 2;\nconst sumEven = (n) => Math.floor(n / 2) * (Math.floor(n / 2) + 1); // for (", "loop"],
      ["js-sales-report", "const totalPrice = (p) => p.reduce((s, x) => s + x.price, 0);\nconst sortByPrice = (p) => p.sort((a, b) => a.price - b.price);\nconst report = () => ({});", "copy"],
      ["js-render-news", 'const news = [];\nfunction renderNews(items) { document.querySelector("#news").innerHTML = items.map((i) => `<div class="card"><img src="${i.image}" alt="${i.title}"><h3>${i.title}</h3><p>${i.text}</p></div>`).join(""); }', "safe"],
    ];
    for (const [code, solution, failing] of cases) {
      const { checks, html } = challenge(code);
      expect(byId(await grade(checks, solution, html))[failing]!.passed, `${code} ${failing}`).toBe(false);
    }
  }, 30_000);
});

describe("sandbox reports are untrusted", () => {
  const exited = (stdout: string, code: number | null = 0) => readReport({ kind: "exited", code, stdout });

  it("separates a broken sandbox (nothing to record) from a solution that used up its limits", () => {
    expect(readReport({ kind: "unavailable" })).toBeNull();
    expect(exited("", 125)).toBeNull();
    expect(exited("", 1)).toBeNull();
    for (const outcome of [{ kind: "timeout" }, { kind: "output-limit" }, { kind: "exited", code: 137, stdout: "" }, { kind: "exited", code: 0, stdout: "garbage" }] as const) {
      expect(readReport(outcome)).toEqual({ load: { ok: false, kind: "timeout", message: "" }, cases: [] });
    }
  });

  it("does not pass a forged or short report", () => {
    const forged = exited('{"load":{"ok":true},"cases":[{"ok":true},{"passed":true}]}')!;
    expect(gradeJavaScript(add, "", forged).find((r) => r.id === "add")!.passed).toBe(false);
    expect(gradeJavaScript(add, "", exited('{"load":{"ok":true},"cases":[]}')!).find((r) => r.id === "add")!.passed).toBe(false);
  });
});

describe("codeOnly", () => {
  it("drops comments, strings and regular expressions but keeps template code", () => {
    expect(codeOnly('a // for (\nb /* while ( */ c')).toBe("a \nb   c");
    expect(codeOnly('x = "for (" + \'it\\\'s\';')).toBe("x = \"\" + '';");
    expect(codeOnly("`for ( ${a + `${b}`} }`; c")).toBe("`${a + `${b}`}`; c");
    expect(codeOnly("x = /[/]for(/g; y = a / b / c;")).toBe("x = /r/; y = a / b / c;");
    expect(codeOnly("return /\\/*x/.test(s)")).toBe("return /r/.test(s)");
    expect(codeOnly('"unterminated\nnext')).toContain("next");
  });

  it("survives any prefix of real code", () => {
    const code = "const f = (x) => `a${{ b: `c${x}` }.b}d` / 2; /* e */ // f\n'g'";
    for (let i = 0; i <= code.length; i++) expect(() => codeOnly(code.slice(0, i))).not.toThrow();
  });
});

describe("JavaScript check definitions", () => {
  const invalid: Array<[string, unknown]> = [
    ["no cases", { ...meta("a"), type: "run", cases: [] }],
    ["no return", { ...meta("a"), type: "run", cases: [{ run: "x", expect: 1 }] }],
    ["no expectation", { ...meta("a"), type: "run", cases: [{ run: "return 1;" }] }],
    ["no patterns", { ...meta("a"), type: "source" }],
    ["bad pattern", { ...meta("a"), type: "source", uses: ["("] }],
    ["only source checks", source(meta("a"), { uses: ["a"] })],
  ];
  it.each(invalid)("rejects %s", (_name, check) => {
    expect(() => parseChecks([check])).toThrow(CheckDefinitionError);
  });
  it("rejects a mixture with HTML/CSS checks", () => {
    expect(() => parseChecks([...add, { ...meta("b"), type: "doctype" }])).toThrow(/cannot be mixed/);
  });
});

describe("localized JavaScript feedback", () => {
  const details = [
    "Your code has a syntax error (line 3): SyntaxError: Unexpected token",
    "Your code has a syntax error: SyntaxError: Unexpected token",
    "Your code stopped with an error (line 2): TypeError: x is not a function",
    "Your code stopped with an error: ReferenceError: add is not defined",
    "Your code did not finish within the time and memory limits. Look for a loop that never ends.",
    "The code waits for a promise that never finishes. Check that it is resolved or rejected.",
    "The page has no element that matches #theme",
    "Not checked: first make the code run without errors.",
    "add(2, 3) should give 5, but your code gave -1.",
  ];
  it.each(details)("%s", (detail) => {
    for (const locale of ["uz", "ru"] as const) expect(localizeDetail(locale, detail)).not.toMatch(/Your code|The code|The page|Not checked|should give|undefined/);
  });
  it("keeps values and line numbers", () => {
    expect(localizeDetail("uz", details[0]!)).toBe("Kodingizda sintaksis xatosi bor (3-qator): SyntaxError: Unexpected token");
    expect(localizeDetail("ru", details[8]!)).toBe("add(2, 3): ожидалось 5, а ваш код дал -1.");
  });
  it("translates every visible case name that is not code", () => {
    const names = PRACTICE_CHALLENGES.flatMap((c) => c.checks.flatMap((check) => (check.type === "run" ? check.cases.flatMap((item) => item.show ?? []) : [])));
    // A call such as add(2, 3) and a request such as GET /tasks/1 are code in every language.
    const isCode = (name: string) => /^[\w.]+\(.*\)$/s.test(name) || /^(GET|POST|PUT|PATCH|DELETE) \//.test(name);
    for (const name of names.filter((n) => / /.test(n) && !isCode(n))) {
      const detail = `${name} should give 1, but your code gave 2.`;
      for (const locale of ["uz", "ru"] as const) expect(localizeDetail(locale, detail).startsWith(`${name}:`), name).toBe(false);
    }
  });
  it("translates labels and hints of stored results", () => {
    const { checks } = challenge("js-sum-range");
    const stored = [{ id: "sum", label: "x", passed: false, message: checks[0]!.hint }, { id: JS_RUNS_CHECK_ID, label: "x", passed: true }];
    expect(outcomesText("uz", "js-sum-range", checks, stored).map((r) => r.label)).toEqual(["sumTo n gacha har bir sonni qoʻshadi", "Kod sintaksis va ishga tushirish xatolarisiz ishlaydi"]);
  });
});

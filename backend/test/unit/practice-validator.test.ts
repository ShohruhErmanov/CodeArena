import { describe, expect, it } from "vitest";
import { CheckDefinitionError, parseChecks, publicRequirements, type Check } from "../../src/modules/practice/domain/checks.js";
import { parseCss } from "../../src/modules/practice/domain/css-parser.js";
import { checkHtmlStructure } from "../../src/modules/practice/domain/html-structure.js";
import { canBypassLocks, challengeState, practiceRewardKey } from "../../src/modules/practice/domain/progress.js";
import { stripStatePseudos, usesPseudo } from "../../src/modules/practice/domain/selectors.js";
import { assertSelectorsValid, evaluateSolution } from "../../src/modules/practice/domain/validator.js";

const page = (body: string) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>t</title></head><body>${body}</body></html>`;
const result = (checks: Check[], html: string, css = "") => evaluateSolution(checks, { html, css });
const own = (checks: Check[], html: string, css = "") => result(checks, html, css).slice(0, checks.length);

describe("parseCss", () => {
  it("reads rules, selector lists, declarations, media conditions and keyframes", () => {
    const sheet = parseCss(`
      /* comment */
      h1, .title > span { color: RED; margin: 0 auto !important; }
      @media (max-width: 600px) { .cards { flex-direction: column; } }
      @keyframes spin { from { transform: rotate(0); } 50% { opacity: .5 } to { transform: rotate(360deg); } }
      :root { --Brand-Color: #123; }
      a { background: url("data:image/svg+xml;utf8,<svg>;</svg>"); }
    `);
    expect(sheet.errors).toEqual([]);
    expect(sheet.rules[0]).toEqual({
      selectors: ["h1", ".title > span"],
      declarations: [
        { property: "color", value: "RED", important: false },
        { property: "margin", value: "0 auto", important: true },
      ],
      media: [],
    });
    expect(sheet.rules[1]!.media).toEqual(["(max-width: 600px)"]);
    expect(sheet.keyframes).toEqual([{ name: "spin", steps: 3 }]);
    expect(sheet.rules[2]!.declarations[0]!.property).toBe("--Brand-Color");
    expect(sheet.rules[3]!.declarations).toHaveLength(1);
  });

  it("reports the syntax mistakes learners make", () => {
    expect(parseCss("h1 { color: red;").errors[0]).toMatch(/never closed/);
    expect(parseCss("h1 { color: red; } }").errors[0]).toMatch(/extra \}/);
    expect(parseCss("h1 { color red; }").errors[0]).toMatch(/not a declaration/);
    expect(parseCss("h1 { color: ; }").errors[0]).toMatch(/no value/);
    expect(parseCss("/* open comment").errors[0]).toMatch(/comment/);
    expect(parseCss("color: red;").errors[0]).toMatch(/outside any rule/);
  });

  it("is linear and survives hostile input", () => {
    const start = Date.now();
    parseCss("{".repeat(20_000));
    parseCss(`a{b:${"(".repeat(20_000)}}`);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});

describe("checkHtmlStructure", () => {
  it("accepts valid documents, void elements, optional end tags and SVG", () => {
    expect(checkHtmlStructure(page("<ul><li>a<li>b</ul><p>x<p>y<img src=a.png alt=''><br/><svg><path d='M0'/></svg>"))).toEqual([]);
    expect(checkHtmlStructure("<p>a < b and <!-- <div> --> fine</p><textarea><div></textarea>")).toEqual([]);
  });

  it("reports unclosed, misnested and stray tags with line numbers", () => {
    expect(checkHtmlStructure("<div>\n<section>\n</div>")[0]).toEqual({ line: 3, message: "<section> (line 2) must be closed before </div>" });
    expect(checkHtmlStructure("<main>\n  <div>")).toEqual([
      { line: 1, message: "<main> opened on line 1 is never closed" },
      { line: 2, message: "<div> opened on line 2 is never closed" },
    ]);
    expect(checkHtmlStructure("</span>")[0]!.message).toMatch(/no matching <span>/);
    expect(checkHtmlStructure("<div/>")[0]!.message).toMatch(/does not close/);
    expect(checkHtmlStructure("<br></br>")[0]!.message).toMatch(/void element/);
  });
});

describe("selectors", () => {
  it("strips state pseudo-classes and pseudo-elements, keeping structural ones", () => {
    expect(stripStatePseudos(".card:hover::after")).toBe(".card");
    expect(stripStatePseudos("#menu-toggle:checked ~ .menu")).toBe("#menu-toggle ~ .menu");
    expect(stripStatePseudos("nav :focus")).toBe("nav *");
    expect(stripStatePseudos("li:nth-child(2n+1):hover")).toBe("li:nth-child(2n+1)");
    expect(stripStatePseudos("::placeholder")).toBe("*");
    expect(stripStatePseudos("input:valid")).toBe("input");
  });

  it("detects pseudo usage by name, not by prefix", () => {
    expect(usesPseudo("a:focus-visible", ["focus"])).toBe(false);
    expect(usesPseudo("a:focus-visible", ["focus-visible"])).toBe(true);
    expect(usesPseudo(".q::before", ["before"])).toBe(true);
    expect(usesPseudo(".q:before", ["before"])).toBe(true);
  });
});

describe("evaluateSolution", () => {
  const flexOrGrid: Check = {
    id: "layout",
    label: "Cards are laid out",
    hint: "Use flex or grid",
    type: "anyOf",
    checks: [
      { type: "css", target: ".cards", property: "display", value: { oneOf: ["flex"] } },
      { type: "css", target: ".cards", property: "display", value: { oneOf: ["grid"] } },
    ],
  };

  it("accepts different valid implementations", () => {
    const html = page('<div class="cards"><div>1</div></div>');
    expect(own([flexOrGrid], html, ".cards { display: flex }")[0]!.passed).toBe(true);
    expect(own([flexOrGrid], html, "div.cards{display:GRID}")[0]!.passed).toBe(true);
    expect(own([flexOrGrid], html, "body > div { display: grid; }")[0]!.passed).toBe(true);
    expect(own([flexOrGrid], `${html}<style>.cards{display:flex}</style>`)[0]!.passed).toBe(true);
    expect(own([flexOrGrid], html, ".other { display: flex }")[0]).toEqual({ id: "layout", label: "Cards are laid out", passed: false, message: "Use flex or grid" });
  });

  it("matches rules with pseudo-classes against the elements they style", () => {
    const hover: Check = { id: "hover", label: "hover", hint: "h", type: "css", target: ".button", property: "background", pseudo: ["hover"] };
    const html = page('<a class="button">Go</a>');
    expect(own([hover], html, ".button:hover { background: blue }")[0]!.passed).toBe(true);
    expect(own([hover], html, ".button { background: blue }")[0]!.passed).toBe(false);
  });

  it("filters by media condition", () => {
    const stack: Check = { id: "stack", label: "s", hint: "h", type: "css", target: "ul", property: "flex-direction", media: { feature: "max-width" }, value: { oneOf: ["column"] } };
    const html = page("<ul><li>a</li></ul>");
    expect(own([stack], html, "@media (max-width: 600px) { ul { flex-direction: column } }")[0]!.passed).toBe(true);
    expect(own([stack], html, "ul { flex-direction: column }")[0]!.passed).toBe(false);
    expect(own([stack], html, "@media (min-width: 600px) { ul { flex-direction: column } }")[0]!.passed).toBe(false);
  });

  it("counts elements that satisfy text and attribute rules", () => {
    const alt: Check = { id: "alt", label: "a", hint: "h", type: "element", selector: "img", count: { min: 2 }, attrs: [{ name: "alt", nonEmpty: true }] };
    expect(own([alt], page('<img src=a alt="A"><img src=b alt="">'))[0]!.passed).toBe(false);
    expect(own([alt], page('<img src=a alt="A"><img src=b alt="B">'))[0]!.passed).toBe(true);
  });

  it("checks labels, in-page anchors, keyframes, custom properties and class naming", () => {
    const labels: Check = { id: "l", label: "l", hint: "h", type: "labelledControls", selector: "input", count: { min: 2 } };
    expect(own([labels], page('<label for="a">A</label><input id="a"><label>B <input></label>'))[0]!.passed).toBe(true);
    expect(own([labels], page('<input id="a"><input aria-label="B">'))[0]!.message).toMatch(/no label/);

    const anchors: Check = { id: "a", label: "a", hint: "h", type: "anchorTargets" };
    expect(own([anchors], page('<a href="#x">x</a><h2 id="x">X</h2>'))[0]!.passed).toBe(true);
    expect(own([anchors], page('<a href="#missing">x</a>'))[0]!.message).toMatch(/#missing/);

    const keyframes: Check = { id: "k", label: "k", hint: "h", type: "keyframes" };
    expect(own([keyframes], page("<i></i>"), "@keyframes spin{from{}to{}} i{animation: 1s spin infinite}")[0]!.passed).toBe(true);
    expect(own([keyframes], page("<i></i>"), "@keyframes spin{from{}to{}}")[0]!.message).toMatch(/no rule uses it/);

    const tokens: Check = { id: "t", label: "t", hint: "h", type: "customProperties", minDefined: 2, minUsed: 2 };
    expect(own([tokens], page(""), ":root{--a:1px;--b:red} p{margin:var(--a);color:var(--b)}")[0]!.passed).toBe(true);
    expect(own([tokens], page(""), ":root{--a:1px;--b:red} p{color:var(--c)}")[0]!.passed).toBe(false);

    const bem: Check = { id: "b", label: "b", hint: "h", type: "classNames", pattern: "^[a-z]+(__[a-z]+)?(--[a-z]+)?$", min: 2 };
    expect(own([bem], page('<div class="card card--big"><p class="card__text"></p></div>'))[0]!.passed).toBe(true);
    expect(own([bem], page('<div class="cardBox"></div>'))[0]!.message).toMatch(/cardBox/);
  });

  it("always appends the standard checks: structure, CSS syntax and HTML/CSS only", () => {
    const results = result([], "<div><span>x</div>", "a { color: red");
    expect(results.map((r) => [r.id, r.passed])).toEqual([
      ["std-html-structure", false],
      ["std-css-syntax", false],
      ["std-html-css-only", true],
    ]);
    expect(results[0]!.message).toMatch(/^Line 1: /);
  });

  it("never runs learner scripts and rejects them", () => {
    const g = globalThis as { __practicePwned?: boolean };
    const results = result([], page('<script>globalThis.__practicePwned = true</script><img src=x onerror="globalThis.__practicePwned = true">'));
    expect(g.__practicePwned).toBeUndefined();
    expect(results.find((r) => r.id === "std-html-css-only")).toMatchObject({ passed: false });
    expect(result([], page('<a href=" javascript:alert(1)">x</a>')).find((r) => r.id === "std-html-css-only")!.passed).toBe(false);
    expect(result([], page('<p onclick="x()">x</p>')).find((r) => r.id === "std-html-css-only")!.message).toMatch(/onclick/);
  });

  it("treats an invalid learner selector as matching nothing instead of failing", () => {
    const check: Check = { id: "c", label: "c", hint: "h", type: "css", target: "p", property: "color" };
    expect(own([check], page("<p>x</p>"), "p:::nope { color: red } p { color: blue }")[0]!.passed).toBe(true);
  });
});

describe("check definitions", () => {
  it("publishes only ids and labels, never the rules or hints", () => {
    const checks = parseChecks([{ id: "h1", label: "Has a heading", hint: "Add <h1>", type: "element", selector: "h1" }]);
    const requirements = publicRequirements(checks);
    expect(requirements[0]).toEqual({ id: "h1", label: "Has a heading" });
    expect(JSON.stringify(requirements)).not.toMatch(/selector|hint|Add <h1>/);
  });

  it("rejects malformed definitions", () => {
    expect(() => parseChecks([])).toThrow(CheckDefinitionError);
    expect(() => parseChecks([{ id: "x", label: "l", hint: "h", type: "nope" }])).toThrow(/known check type/);
    expect(() => parseChecks([{ id: "x", label: "l", hint: "h", type: "cssAvoid", selector: "(" }])).toThrow(/regular expression/);
    expect(() => parseChecks([{ id: "std-x", label: "l", hint: "h", type: "doctype" }])).toThrow(/std-/);
    expect(() => parseChecks([{ id: "a", label: "l", hint: "h", type: "doctype" }, { id: "a", label: "l", hint: "h", type: "doctype" }])).toThrow(/duplicated/);
    expect(() => assertSelectorsValid(parseChecks([{ id: "a", label: "l", hint: "h", type: "element", selector: "div[" }]))).toThrow(/invalid selector/);
  });
});

describe("progress", () => {
  it("unlocks a challenge once all prerequisites are completed", () => {
    expect(challengeState(3, [1, 2], new Set([1]))).toBe("LOCKED");
    expect(challengeState(3, [1, 2], new Set([1, 2]))).toBe("AVAILABLE");
    expect(challengeState(3, [1, 2], new Set([3]))).toBe("COMPLETED");
    expect(challengeState(1, [], new Set())).toBe("AVAILABLE");
  });

  it("lets only administrators bypass locks", () => {
    expect(["STUDENT", "MENTOR", "COMPANY_OWNER"].some(canBypassLocks)).toBe(false);
    expect(canBypassLocks("ADMIN") && canBypassLocks("SUPER_ADMIN")).toBe(true);
  });

  it("builds one reward key per user and challenge", () => {
    expect(practiceRewardKey(7, "u-1")).toBe("PRACTICE_CHALLENGE:7:u-1");
  });
});

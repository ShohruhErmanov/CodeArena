import { describe, expect, it } from "vitest";
import { jsxClosingTag, jsxRanges } from "./jsxTools";

describe("jsxClosingTag", () => {
  it.each([
    ["<div>", "</div>"],
    ["return <CourseCard>", "</CourseCard>"],
    ["<ThemeContext.Provider value={{ theme }}>", "</ThemeContext.Provider>"],
    ["<button onClick={() => save(a > b)} disabled>", "</button>"],
    ["{open && <p className=\"a > b\">", "</p>"],
    ["<>", "</>"],
  ])("closes %s", (before, expected) => {
    expect(jsxClosingTag(before, "")).toBe(expected);
  });

  it.each(["<input>", "<img src={a} />", "const f = () =>", "<button onClick={() =>", "if (a<b && c>", "if (a <b && c >", "<p>a >"])("leaves %s alone", (before) => {
    expect(jsxClosingTag(before, "")).toBeNull();
  });

  it("does not close twice", () => {
    expect(jsxClosingTag("<li>", "</li>")).toBeNull();
    expect(jsxClosingTag("<Card>", " </Card>")).toBeNull();
    expect(jsxClosingTag("<>", "</>")).toBeNull();
  });
});

describe("jsxRanges", () => {
  const names = (code: string) => jsxRanges(code).map(({ kind, start, end }) => `${kind}:${code.slice(start, end)}`);

  it("finds tags and attributes, also around expressions", () => {
    expect(names('<button type="button" onClick={() => a > b} disabled>{x}</button>')).toEqual(["tag:button", "attribute:type", "attribute:onClick", "attribute:disabled", "tag:button"]);
    expect(names("items.map((x) => <Card key={x.id} {...x} />)")).toEqual(["tag:Card", "attribute:key"]);
  });

  it("ignores comparisons and comments", () => {
    expect(names("if (a<b && c>d) {} // <div>\n/* <p> */")).toEqual([]);
  });
});

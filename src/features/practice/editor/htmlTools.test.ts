import { describe, expect, it } from "vitest";
import { closingTagFor, htmlProblems } from "./htmlTools";

describe("closingTagFor", () => {
  it("closes an opening tag when its > is typed", () => {
    expect(closingTagFor("<div>", "")).toBe("</div>");
    expect(closingTagFor('  <section class="hero">', "")).toBe("</section>");
    expect(closingTagFor("<my-card>", "")).toBe("</my-card>");
  });

  it("leaves void, self-closing, closing tags, comments and text alone", () => {
    expect(closingTagFor("<br>", "")).toBeNull();
    expect(closingTagFor('<img src="a.png">', "")).toBeNull();
    expect(closingTagFor("<div />", "")).toBeNull();
    expect(closingTagFor("</div>", "")).toBeNull();
    expect(closingTagFor("<!-- note -->", "")).toBeNull();
    expect(closingTagFor("a > b", "")).toBeNull();
    expect(closingTagFor("<p>a >", "")).toBeNull();
    expect(closingTagFor("< div>", "")).toBeNull();
  });

  it("waits while a quoted attribute value contains >", () => {
    expect(closingTagFor('<a title="x >', "")).toBeNull();
    expect(closingTagFor('<a title="x > y">', "")).toBe("</a>");
  });

  it("does not duplicate a closing tag that is already there", () => {
    expect(closingTagFor("<p>", "</p>")).toBeNull();
    expect(closingTagFor("<p>", " </P> more")).toBeNull();
    expect(closingTagFor("<p>", "</span>")).toBe("</p>");
  });
});

describe("htmlProblems", () => {
  const codes = (source: string) => htmlProblems(source).map((p) => `${p.code}:${Object.values(p.params).join(",")}`);

  it("accepts a well-formed document with void, optional-end and raw-text elements", () => {
    const page = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>a < b</title><style>p > a { color: red }</style></head>
<body>
  <!-- <div> in a comment -->
  <ul><li>one<li>two</ul>
  <p>Text with a < sign<br><img src="x.png" alt=""></p>
  <input type="text" />
</body>
</html>`;
    expect(htmlProblems(page)).toEqual([]);
  });

  it("reports unclosed, stray and mismatched tags with their positions", () => {
    expect(codes("<div><span>text</div>")).toEqual(["mismatchedClose:span,div"]);
    expect(codes("<section><h1>Title</h1>")).toEqual(["unclosedTag:section"]);
    expect(codes("<p>x</p></div>")).toEqual(["unexpectedClose:div"]);
    const [problem] = htmlProblems("ok <main>");
    expect(problem).toMatchObject({ code: "unclosedTag", start: 4, end: 8, severity: "error" });
  });

  it("reports unterminated tags and comments", () => {
    expect(codes("<div class='a'\n<p>")).toEqual(["unterminatedTag:div"]);
    expect(codes("<!-- never closed <p>")).toEqual(["unclosedComment:"]);
  });

  it("warns about the public HTML-and-CSS-only rules", () => {
    const problems = htmlProblems('<script>alert(1)</script><button onclick="x()">b</button><a href="javascript:void 0">a</a>');
    expect(problems.map((p) => [p.code, p.severity])).toEqual([
      ["scriptNotAllowed", "warning"],
      ["eventAttribute", "warning"],
      ["javascriptUrl", "warning"],
    ]);
    const onclick = problems[1]!;
    expect('<script>alert(1)</script><button onclick="x()">b</button>'.slice(onclick.start, onclick.end)).toBe("onclick");
  });

  it("caps the number of problems", () => {
    expect(htmlProblems("<div>".repeat(500), 20)).toHaveLength(20);
  });
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES, PRACTICE_LESSONS } from "../../prisma/seed-data/practice/index.js";
import { PRACTICE_RU } from "../../prisma/seed-data/practice/i18n/ru.js";
import { PRACTICE_UZ } from "../../prisma/seed-data/practice/i18n/uz.js";
import { API_MESSAGES, localizeMessage } from "../../src/common/i18n/api-messages.js";
import { resolveLocale } from "../../src/common/i18n/locale.js";
import { effectiveChecks, STANDARD_CHECKS, type Check } from "../../src/modules/practice/domain/checks.js";
import { evaluateSolution } from "../../src/modules/practice/domain/validator.js";
import { challengeText, lessonText, localizeDetail, outcomesText, requirementsText } from "../../src/modules/practice/practice-i18n.js";

const page = (body: string) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>t</title></head><body>${body}</body></html>`;

describe("resolveLocale", () => {
  it.each([
    [undefined, "en"],
    ["", "en"],
    ["uz", "uz"],
    ["ru-RU,ru;q=0.9,en;q=0.8", "ru"],
    ["de-DE,uz;q=0.5", "uz"],
    ["en;q=0.2,ru;q=0.9", "ru"],
    ["fr, de", "en"],
    ["ru;q=0", "en"],
    [["uz-Latn-UZ"], "uz"],
  ] as const)("%s → %s", (header, expected) => {
    expect(resolveLocale(header as string | string[] | undefined)).toBe(expected);
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "generated" ? [] : sourceFiles(path);
    return path.endsWith(".ts") ? [path] : [];
  });
}

describe("API message translations", () => {
  const sources = sourceFiles(join(import.meta.dirname, "../../src")).map((path) => readFileSync(path, "utf8"));

  it("covers every literal ApiError message and DTO validation message in the code", () => {
    const literals = new Set<string>();
    for (const source of sources) {
      for (const match of source.matchAll(/new ApiError\(\s*[^,]+,\s*"[A-Z_]+",\s*"((?:[^"\\]|\\.)*)"/g)) literals.add(match[1]!);
      for (const match of source.matchAll(/\bmessage: "((?:[^"\\]|\\.)*)"/g)) literals.add(match[1]!);
      for (const match of source.matchAll(/\bconflict\("[A-Z_]+",\s*"((?:[^"\\]|\\.)*)"/g)) literals.add(match[1]!);
      // Domain verdicts and validation problems that end up in error messages or details.
      for (const match of source.matchAll(/\bno\("[A-Z_]+",\s*"((?:[^"\\]|\\.)*)"/g)) literals.add(match[1]!);
      for (const match of source.matchAll(/problems\.push\("((?:[^"\\]|\\.)*)"\)/g)) literals.add(match[1]!);
      for (const match of source.matchAll(/^\s+return "([A-Z][^"]{20,})";$/gm)) literals.add(match[1]!);
      // Authoring publication checks and content validation errors (the CSS parser's own
      // errors are practice feedback, translated by practice-i18n instead).
      if (/publicationErrors|private async inspect/.test(source)) for (const match of source.matchAll(/errors\.push\((?:label \+ )?"((?:[^"\\]|\\.)*)"\)/g)) literals.add(match[1]!);
      for (const match of source.matchAll(/new ContentError\("((?:[^"\\]|\\.)*)"\)/g)) literals.add(match[1]!);
    }
    expect(literals.size).toBeGreaterThan(60);
    const missing = [...literals].filter((text) => localizeMessage("uz", text) === text || localizeMessage("ru", text) === text);
    expect(missing).toEqual([]);
  });

  it("translates templated messages and class-validator defaults, and keeps unknown text", () => {
    expect(localizeMessage("ru", "Up to 3 attempts per 24 hours")).toBe("Не более 3 попыток за 24 часа");
    expect(localizeMessage("uz", "Skill html-css not found")).toBe("html-css koʻnikmasi topilmadi");
    expect(localizeMessage("uz", "property xp should not exist")).toBe("xp maydoni ruxsat etilmagan");
    expect(localizeMessage("ru", "password must be longer than or equal to 10 characters")).toBe("password должно содержать не менее 10 символов");
    expect(localizeMessage("uz", "repositoryUrl must start with https://")).toBe("repositoryUrl https:// bilan boshlanishi kerak");
    expect(localizeMessage("ru", "Rate Skill relevance")).toBe("Оцените: Skill relevance");
    expect(localizeMessage("ru", "Something brand new")).toBe("Something brand new");
    expect(localizeMessage("uz", "Question 2: Remove duplicate keys.")).toBe("2-savol: Takroriy kalitlarni olib tashlang.");
    expect(localizeMessage("ru", 'Question 1: "What is 2+2?": no correct option')).toBe('Вопрос 1: "What is 2+2?": нет правильного варианта');
    expect(localizeMessage("en", "Sign in to continue")).toBe("Sign in to continue");
  });

  it("has no empty translations", () => {
    for (const [english, pair] of Object.entries(API_MESSAGES)) {
      expect(pair.uz.trim(), english).not.toBe("");
      expect(pair.ru.trim(), english).not.toBe("");
    }
  });
});

describe("practice content translations", () => {
  it.each([
    ["uz", PRACTICE_UZ],
    ["ru", PRACTICE_RU],
  ] as const)("%s covers every lesson, challenge and check", (_locale, translation) => {
    expect(Object.keys(translation.lessons).map(Number).sort((a, b) => a - b)).toEqual(PRACTICE_LESSONS.map((l) => l.number));
    expect(Object.keys(translation.challenges).sort()).toEqual(PRACTICE_CHALLENGES.map((c) => c.code).sort());
    for (const challenge of PRACTICE_CHALLENGES) {
      const text = translation.challenges[challenge.code]!;
      expect(Object.keys(text.checks).sort(), challenge.code).toEqual(challenge.checks.map((c) => c.id).sort());
      for (const field of [text.title, text.description, text.learningObjective, text.instructions]) expect(field.trim()).not.toBe("");
    }
  });

  it("localizes titles, requirements and stored results without touching ids or pass state", () => {
    const challenge = PRACTICE_CHALLENGES[0]!;
    const checks = effectiveChecks(challenge.checks as Check[]);
    expect(challengeText("en", challenge.code, { title: challenge.title }).title).toBe(challenge.title);
    expect(challengeText("ru", challenge.code, { title: challenge.title }).title).toBe(PRACTICE_RU.challenges[challenge.code]!.title);
    expect(lessonText("uz", { number: 13, title: null, summary: "x", note: "y" }).title).toBeNull();

    const requirements = requirementsText("uz", challenge.code, checks.map(({ id, label }) => ({ id, label })));
    expect(requirements.map((r) => r.id)).toEqual(checks.map((c) => c.id));
    expect(requirements.at(-1)!.label).not.toBe(STANDARD_CHECKS.at(-1)!.label);

    const results = evaluateSolution(challenge.checks as Check[], { html: "<p>", css: "" });
    const localized = outcomesText("ru", challenge.code, checks, results);
    expect(localized.map((r) => [r.id, r.passed])).toEqual(results.map((r) => [r.id, r.passed]));
    const firstFailed = localized.findIndex((r) => !r.passed);
    expect(localized[firstFailed]!.message).not.toBe(results[firstFailed]!.message);
    expect(outcomesText("en", challenge.code, checks, results)).toBe(results);
  });

  it("translates every kind of validator explanation", () => {
    const own: Check[] = [
      { id: "l", label: "l", hint: "h", type: "labelledControls", selector: "input", count: { min: 3 } },
      { id: "a", label: "a", hint: "h", type: "anchorTargets", count: { exact: 2 } },
      { id: "k", label: "k", hint: "h", type: "keyframes" },
      { id: "t", label: "t", hint: "h", type: "customProperties", minDefined: 2, minUsed: 2 },
      { id: "b", label: "b", hint: "h", type: "classNames", pattern: "^[a-z]+$" },
      { id: "s", label: "s", hint: "h", type: "cssAvoid", selector: "#" },
    ];
    const samples = [
      evaluateSolution(own, { html: page('<input id="x"><a href="#nope">x</a><div class="Bad"></div>'), css: "#x{color:red}" }),
      evaluateSolution(own, { html: page('<input id="x"><input><input>'), css: "@keyframes s{from{}to{}} :root{--a:1}" }),
      evaluateSolution([], { html: "<div><span>x</div></span></b><br></br><p/><!-- open", css: "a { color red; b: ; } } x {" }),
      evaluateSolution([], { html: page('<script></script>'), css: "/* open" }),
      evaluateSolution([], { html: page('<p onclick="x()">x</p><img/ src="x" alt="">'), css: "color: red; { a: b }" }),
      evaluateSolution([], { html: page('<a href="javascript:alert(1)">x</a>'), css: "" }),
    ];
    const english = /\b(is never closed|has no matching|void element|does not close|is missing|not a declaration|not a valid|has no value|outside any rule|extra \}|no selector|Define|Expected|have no label|No element|Remove the|naming rule|Change these|Line \d)/;
    let translated = 0;
    for (const results of samples) {
      for (const result of results) {
        if (result.passed || !result.message || result.message === "h") continue;
        for (const locale of ["uz", "ru"] as const) {
          expect(localizeDetail(locale, result.message), result.message).not.toMatch(english);
        }
        translated++;
      }
    }
    expect(translated).toBeGreaterThanOrEqual(10);
  });
});

import { describe, expect, it } from "vitest";
import { ASSESSMENTS_RU } from "../../prisma/seed-data/assessment-i18n/ru.js";
import { ASSESSMENTS_UZ } from "../../prisma/seed-data/assessment-i18n/uz.js";
import { ASSESSMENTS } from "../../prisma/seed-data/skills.js";
import { assessmentQuestion, assessmentText, attemptIn, certificatesIn, progressNoteIn, reviewIn } from "../../src/modules/assessments/assessment-i18n.js";

const LANGUAGES = [["uz", ASSESSMENTS_UZ], ["ru", ASSESSMENTS_RU]] as const;
/** The page composes these itself (`assessmentTitle` in src/i18n/content.ts). */
const COMPOSED = /^.+: (Beginner|Intermediate|Advanced|Expert) (assessment|practical)$|^.+ technical assessment$/;
/** Only code, commands and status lines may stay as they are: not a capitalized word, nor words in a row outside a command. */
const PROSE = /^[A-Z][a-z]+( |$)|^(?!git |npm )[^=(<]*\b[a-z]+ [a-z]{2,}/;

describe.each(LANGUAGES)("skill assessments in %s", (locale, translation) => {
  it("has a text for every assessment and none for an unknown one", () => {
    expect(Object.keys(translation.assessments).sort()).toEqual(ASSESSMENTS.map((a) => a.code).sort());
    const shared = ASSESSMENTS.map((a) => a.instructions);
    for (const english of Object.keys(translation.instructions)) expect(shared, english).toContain(english);
  });

  it("translates every title, instruction and description", () => {
    for (const a of ASSESSMENTS) {
      if (!COMPOSED.test(a.title)) expect(assessmentText(locale, a.title), a.title).not.toBe(a.title);
      else expect(translation.assessments[a.code]!.title, a.title).toBeUndefined();
      expect(assessmentText(locale, a.instructions), a.code).not.toBe(a.instructions);
      if (a.practical?.description) expect(assessmentText(locale, a.practical.description), a.code).not.toBe(a.practical.description);
    }
  });

  it("translates every question, with as many options, all different", () => {
    for (const a of ASSESSMENTS) {
      expect(translation.assessments[a.code]!.questions?.length ?? 0, a.code).toBe(a.questions?.length ?? 0);
      a.questions?.forEach((q, i) => {
        const texts = translation.assessments[a.code]!.questions![i]!;
        // Only the prompt: options that are all code. Otherwise one entry per option.
        expect([1, q.options.length + 1], q.prompt).toContain(texts.length);
        const shown = assessmentQuestion(locale, { prompt: q.prompt, options: q.options });
        expect(shown.prompt).not.toBe(q.prompt);
        expect(shown.options.map((o) => o.id)).toEqual(q.options.map((o) => o.id));
        expect(new Set(shown.options.map((o) => o.text)).size, q.prompt).toBe(q.options.length);
        shown.options.forEach((o, j) => {
          if (o.text === q.options[j]!.text) expect(o.text, `${a.code}: still English`).not.toMatch(PROSE);
        });
      });
    }
  });

  it("keeps the numbers and the code of a question", () => {
    // CPU, UI and ID are words here, and both languages have their own.
    const code = /(?!CPU|UI|ID)(?:`[^`]+`|\b\d[\d.:]*\b|\b[A-Z]{2,}\b|\b[a-z]+[A-Z]\w*\b|\b\w+_\w+\b)/g;
    const missing: string[] = [];
    for (const a of ASSESSMENTS) {
      a.questions?.forEach((q) => {
        const shown = assessmentQuestion(locale, { prompt: q.prompt, options: q.options });
        const pairs = [[q.prompt, shown.prompt], ...q.options.map((o, j) => [o.text, shown.options[j]!.text])] as [string, string][];
        for (const [english, text] of pairs) for (const token of english.match(code) ?? []) if (!text.includes(token)) missing.push(`${a.code}: ${token} in "${text}"`);
      });
    }
    expect(missing).toEqual([]);
  });

  it("writes the language's own letters", () => {
    const all = JSON.stringify(translation.assessments);
    if (locale === "uz") {
      // ʻ in oʻ and gʻ, ʼ inside a word; ’ only before the ending of a foreign one (Clickjacking’dan).
      expect(all.match(/.{12}(?<!Clickjackin)[oOgG]['’ʼ].{5}|\b(ma|ta|a|e|san|qat|is|ba)['’]\w+/gi) ?? []).toEqual([]);
      expect(all).not.toMatch(/[а-яё]/i);
    } else expect(all).not.toMatch(/[ʻʼ]/);
  });
});

describe("what is shown", () => {
  const seed = ASSESSMENTS.find((a) => a.code === "javascript-beginner")!;
  const attempt = {
    id: "x",
    assessment: { title: seed.title, instructions: seed.instructions, level: "BEGINNER" },
    questions: seed.questions!.map((q, id) => ({ id, prompt: q.prompt, options: q.options, multiple: q.multiple ?? false })),
    practical: null,
  };

  it("changes words only, and nothing in English", () => {
    expect(attemptIn("en", attempt)).toEqual(attempt);
    const uz = attemptIn("uz", attempt);
    expect(uz.questions.map(({ id, multiple, options }) => [id, multiple, options.map((o) => o.id)])).toEqual(attempt.questions.map(({ id, multiple, options }) => [id, multiple, options.map((o) => o.id)]));
    expect(uz.assessment.title).toBe(seed.title);
    expect(uz.assessment.instructions).not.toBe(seed.instructions);
  });

  it("shows a question an author changed as the author wrote it", () => {
    const seeded = ASSESSMENTS.find((a) => a.code === "html-css-advanced")!.questions![1]!;
    const reworded = { prompt: `${seeded.prompt} Really?`, options: seeded.options };
    expect(assessmentQuestion("ru", reworded)).toBe(reworded);
    const optionChanged = { prompt: seeded.prompt, options: seeded.options.map((o, i) => (i === 0 ? { ...o, text: "Something else" } : o)) };
    expect(assessmentQuestion("ru", optionChanged)).toBe(optionChanged);
    // Another order is the same question.
    const turned = assessmentQuestion("ru", { prompt: seeded.prompt, options: seeded.options.toReversed() });
    expect(turned.options).toEqual(assessmentQuestion("ru", { prompt: seeded.prompt, options: seeded.options }).options.toReversed());
  });

  it("translates titles in the CV, the review and the history, and leaves a mentor's words", () => {
    const title = "Diagnose a responsive dashboard";
    const uz = assessmentText("uz", title);
    expect(uz).not.toBe(title);
    expect(certificatesIn("uz", { certificates: [{ title, score: 90 }] }).certificates).toEqual([{ title: uz, score: 90 }]);
    expect(reviewIn("uz", { attempt: null })).toEqual({ attempt: null });
    const note = (eventType: string, text: string | null) => progressNoteIn("uz", { eventType, note: text }).note;
    expect(note("ASSESSMENT_PASSED", `${title}: 100%`)).toBe(`${uz}: 100%`);
    expect(note("LEVEL_VERIFIED", `Verified by passing ${title}`)).toBe(`Verified by passing ${uz}`);
    expect(note("VERIFICATION_REQUESTED", `Submitted ${title} for mentor review`)).toBe(`Submitted ${uz} for mentor review`);
    expect(note("VERIFICATION_REJECTED", title)).toBe(title);
    expect(note("LEVEL_VERIFIED", "Approved by mentor review")).toBe("Approved by mentor review");
    expect(note("VERIFICATION_WITHDRAWN", null)).toBeNull();
  });
});

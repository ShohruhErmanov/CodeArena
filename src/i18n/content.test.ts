import { afterEach, describe, expect, it } from "vitest";
import { getLocale, translate, useLocaleStore } from "@/i18n";
import { progressNote } from "./content";

const skill = { code: "javascript", name: "JavaScript" };
const start = getLocale();
afterEach(() => useLocaleStore.setState({ locale: start }));

describe("notes of the skill history", () => {
  const note = (eventType: string, text: string | null) => progressNote(translate, { eventType, note: text, skill });

  it("words the server's notes in the player's language", () => {
    useLocaleStore.setState({ locale: "uz" });
    const passed = note("ASSESSMENT_PASSED", "JavaScript: Beginner assessment: 90%");
    expect(passed).toMatch(/: 90%$/);
    expect(passed).not.toContain("assessment");
    for (const text of ["Verified by passing JavaScript: Beginner assessment", "Submitted JavaScript: Intermediate practical for mentor review", "Approved by mentor review"]) {
      expect(note("LEVEL_VERIFIED", text)).not.toMatch(/passing|assessment|practical|mentor review/);
    }
  });

  it("keeps them in English as they are, and a mentor's words everywhere", () => {
    useLocaleStore.setState({ locale: "en" });
    for (const text of ["JavaScript: Beginner assessment: 90%", "Verified by passing JavaScript: Beginner assessment", "Approved by mentor review"]) expect(note("LEVEL_VERIFIED", text)).toBe(text);
    useLocaleStore.setState({ locale: "ru" });
    expect(note("VERIFICATION_REJECTED", "Approved by mentor review")).toBe("Approved by mentor review");
    expect(note("VERIFICATION_WITHDRAWN", null)).toBe("");
  });
});

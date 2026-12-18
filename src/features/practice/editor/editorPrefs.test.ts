// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { clampFontSize, DEFAULT_PREFS, readPrefs, writePrefs } from "./editorPrefs";

afterEach(() => localStorage.clear());

describe("editor preferences", () => {
  it("round-trips font size and word wrap", () => {
    writePrefs({ fontSize: 18, wordWrap: false });
    expect(readPrefs()).toEqual({ fontSize: 18, wordWrap: false });
  });

  it("falls back to defaults for missing or malformed storage", () => {
    expect(readPrefs()).toEqual(DEFAULT_PREFS);
    localStorage.setItem("codearena.editor", "{not json");
    expect(readPrefs()).toEqual(DEFAULT_PREFS);
    localStorage.setItem("codearena.editor", JSON.stringify({ fontSize: "huge", wordWrap: 1 }));
    expect(readPrefs()).toEqual(DEFAULT_PREFS);
  });

  it("keeps the font size in a readable range", () => {
    expect(clampFontSize(2)).toBe(11);
    expect(clampFontSize(99)).toBe(24);
    localStorage.setItem("codearena.editor", JSON.stringify({ fontSize: 400, wordWrap: true }));
    expect(readPrefs().fontSize).toBe(24);
  });
});

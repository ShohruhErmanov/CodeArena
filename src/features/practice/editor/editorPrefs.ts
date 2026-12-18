/** Editor view preferences. Only presentation lives here, never code or progress. */
export interface EditorPrefs {
  fontSize: number;
  wordWrap: boolean;
}

export const FONT_MIN = 11;
export const FONT_MAX = 24;
export const DEFAULT_PREFS: EditorPrefs = { fontSize: 14, wordWrap: true };

const KEY = "codearena.editor";

export function clampFontSize(size: number): number {
  return Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(size)));
}

export function readPrefs(): EditorPrefs {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof raw !== "object" || raw === null) return DEFAULT_PREFS;
    const { fontSize, wordWrap } = raw as Record<string, unknown>;
    return {
      fontSize: typeof fontSize === "number" && Number.isFinite(fontSize) ? clampFontSize(fontSize) : DEFAULT_PREFS.fontSize,
      wordWrap: typeof wordWrap === "boolean" ? wordWrap : DEFAULT_PREFS.wordWrap,
    };
  } catch {
    // Storage may be blocked (private mode) or hold junk; defaults are fine either way.
    return DEFAULT_PREFS;
  }
}

export function writePrefs(prefs: EditorPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Not being able to remember a font size is not worth bothering the learner about.
  }
}

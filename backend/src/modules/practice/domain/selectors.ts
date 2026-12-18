/**
 * Selector helpers for applying learner CSS rules to the parsed document. A static
 * document has no hover, focus or form state and no pseudo-elements, so a rule such as
 * `.card:hover::after` is matched against the elements it styles (`.card`) with the
 * state pseudo-classes and pseudo-elements removed.
 */

const STATE_PSEUDO_CLASSES = [
  "hover", "focus-visible", "focus-within", "focus", "active", "visited", "link", "any-link", "target",
  "checked", "disabled", "enabled", "valid", "invalid", "required", "optional", "placeholder-shown",
  "read-only", "read-write", "in-range", "out-of-range", "default", "indeterminate", "user-valid", "user-invalid",
];
const LEGACY_PSEUDO_ELEMENTS = ["before", "after", "first-line", "first-letter"];

const STRIP = new RegExp(`::[a-zA-Z-]+(?:\\([^)]*\\))?|:(?:${[...STATE_PSEUDO_CLASSES, ...LEGACY_PSEUDO_ELEMENTS].join("|")})(?![\\w-])`, "gi");

/**
 * The selector without state pseudo-classes and pseudo-elements. Where one formed a
 * whole compound selector (`nav :hover`), `*` keeps the combinator meaningful.
 */
export function stripStatePseudos(selector: string): string {
  const stripped = selector.replace(STRIP, (_match, offset: number, whole: string) => {
    const before = offset === 0 ? "" : whole[offset - 1]!;
    return before === "" || /[\s>+~(,]/.test(before) ? "*" : "";
  });
  const trimmed = stripped.trim();
  return trimmed.length === 0 ? "*" : trimmed;
}

/** True when the selector uses one of the given pseudo-classes or pseudo-elements (names without colons). */
export function usesPseudo(selector: string, names: readonly string[]): boolean {
  return names.some((name) => new RegExp(`:{1,2}${name.replace(/[^a-z-]/gi, "")}(?![\\w-])`, "i").test(selector));
}

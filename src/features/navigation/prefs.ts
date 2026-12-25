/** How the player likes the mini-map; nothing here is progress. */
export interface NavigationPrefs {
  miniMap: boolean;
  /** "heading": the map turns so that the way ahead is up. "north": the map stands still and the arrow turns. */
  orientation: "heading" | "north";
  voice: boolean;
}

export const DEFAULT_PREFS: NavigationPrefs = { miniMap: true, orientation: "heading", voice: false };
const KEY = "codearena.navigation";

export function readPrefs(): NavigationPrefs {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof raw !== "object" || raw === null) return DEFAULT_PREFS;
    const { miniMap, orientation, voice } = raw as Record<string, unknown>;
    return {
      miniMap: typeof miniMap === "boolean" ? miniMap : DEFAULT_PREFS.miniMap,
      orientation: orientation === "north" ? "north" : "heading",
      voice: typeof voice === "boolean" ? voice : DEFAULT_PREFS.voice,
    };
  } catch {
    // Storage may be blocked or hold junk; defaults are fine either way.
    return DEFAULT_PREFS;
  }
}

export function writePrefs(prefs: NavigationPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // The choice then lasts until the page is closed.
  }
}

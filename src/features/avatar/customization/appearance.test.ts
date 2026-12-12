import { describe, expect, it } from "vitest";
import { AVATAR_MATERIAL_NAMES } from "../types/avatar";
import { DEFAULT_APPEARANCE, OUTFIT_ORDER, OUTFITS, resolveAppearanceColors, sanitizeAppearance, SKIN_TONES } from "./appearance";

describe("avatar appearance", () => {
  it("maps an appearance to GLB material names", () => {
    const colors = resolveAppearanceColors({ outfit: "terminal", skinTone: "tone4" });
    expect(colors.get(AVATAR_MATERIAL_NAMES.hoodie)).toBe(OUTFITS.terminal.colors.hoodie);
    expect(colors.get(AVATAR_MATERIAL_NAMES.accent)).toBe(OUTFITS.terminal.colors.accent);
    expect(colors.get(AVATAR_MATERIAL_NAMES.skin)).toBe(SKIN_TONES.tone4);
  });

  it("only uses valid hex colours", () => {
    for (const id of OUTFIT_ORDER) {
      for (const color of Object.values(OUTFITS[id].colors)) expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("sanitises unknown persisted values back to defaults", () => {
    expect(sanitizeAppearance(undefined)).toEqual(DEFAULT_APPEARANCE);
    expect(sanitizeAppearance({ outfit: "pirate" as never, skinTone: "tone5" })).toEqual({ outfit: "midnight", skinTone: "tone5" });
  });
});

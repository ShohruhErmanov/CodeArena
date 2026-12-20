import { describe, expect, it } from "vitest";
import { AVATAR_MATERIAL_NAMES } from "../types/avatar";
import { DEFAULT_APPEARANCE, resolveAppearanceColors } from "./appearance";
import {
  BASE_MODULES, DEFAULT_DETAILS, GLASSES, HAIR_COLORS, HAIR_STYLES, modulesFor, needsWardrobe, sanitizeDetails, TOPS, WARDROBE_MODULES,
} from "./wardrobe";

describe("avatar wardrobe", () => {
  it("offers a module for every choice and a choice for every module", () => {
    const offered = new Set([
      "Body",
      ...HAIR_STYLES.map((c) => `Hair_${c.id}`),
      ...TOPS.map((c) => `Top_${c.id}`),
      ...GLASSES.filter((c) => c.id !== "none").map((c) => `Glasses_${c.id}`),
      "Backpack_classic",
      "Watch_smart",
    ]);
    expect([...offered].sort()).toEqual([...BASE_MODULES, ...WARDROBE_MODULES].sort());
  });

  it("needs the wardrobe file only for choices outside the default look", () => {
    expect(needsWardrobe(DEFAULT_DETAILS)).toBe(false);
    expect(needsWardrobe({ ...DEFAULT_DETAILS, backpack: false, watch: false, hairColor: "silver" })).toBe(false);
    expect(needsWardrobe({ ...DEFAULT_DETAILS, glasses: "round" })).toBe(true);
  });

  it("wears the default pieces until the wardrobe file is there", () => {
    const look = { ...DEFAULT_DETAILS, hair: "bob", top: "tee", glasses: "square", backpack: false } as const;
    expect(modulesFor(look, false)).toEqual(["Body", "Hair_crop", "Top_hoodie", "Watch_smart"]);
    expect(modulesFor(look, true)).toEqual(["Body", "Hair_bob", "Top_tee", "Glasses_square", "Watch_smart"]);
  });

  it("replaces unknown or missing stored values by the defaults", () => {
    expect(sanitizeDetails(undefined)).toEqual(DEFAULT_DETAILS);
    expect(sanitizeDetails({ hair: "mohawk", top: "jacket", backpack: "yes", watch: false })).toEqual({ ...DEFAULT_DETAILS, top: "jacket", watch: false });
  });

  it("colours hair and brows with the chosen colour", () => {
    const copper = HAIR_COLORS.find((c) => c.id === "copper")!;
    expect(resolveAppearanceColors(DEFAULT_APPEARANCE, "copper").get(AVATAR_MATERIAL_NAMES.hair)).toBe(copper.hex);
    for (const { hex } of HAIR_COLORS) expect(hex).toMatch(/^#[0-9a-f]{6}$/);
  });
});

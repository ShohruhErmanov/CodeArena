/**
 * What the avatar can wear. Every choice here is a module in one of two GLBs built by
 * scripts/blender/developer_avatar_v3.py: the avatar file holds the default look, the
 * wardrobe file the rest (it is downloaded only when something from it is chosen).
 *
 * These details are kept on the device. The server profile stores outfit colours and skin tone only.
 */
export type HairStyleId = "crop" | "buzz" | "curls" | "bob" | "bun";
export type HairColorId = "espresso" | "black" | "brown" | "copper" | "blond" | "silver";
export type TopId = "hoodie" | "tee" | "jacket";
export type GlassesId = "none" | "round" | "square";

export interface AvatarDetails {
  hair: HairStyleId;
  hairColor: HairColorId;
  top: TopId;
  glasses: GlassesId;
  backpack: boolean;
  watch: boolean;
}

export interface Choice<Id extends string> {
  id: Id;
  label: string;
}

export const HAIR_STYLES: ReadonlyArray<Choice<HairStyleId>> = [
  { id: "crop", label: "Textured crop" },
  { id: "buzz", label: "Buzz cut" },
  { id: "curls", label: "Curls" },
  { id: "bob", label: "Bob" },
  { id: "bun", label: "Bun" },
];

export const HAIR_COLORS: ReadonlyArray<Choice<HairColorId> & { hex: string }> = [
  { id: "espresso", label: "Espresso", hex: "#2b211c" },
  { id: "black", label: "Black", hex: "#131112" },
  { id: "brown", label: "Brown", hex: "#5b3b26" },
  { id: "copper", label: "Copper", hex: "#8f4420" },
  { id: "blond", label: "Blond", hex: "#c39a5b" },
  { id: "silver", label: "Silver", hex: "#a3a7ad" },
];

export const TOPS: ReadonlyArray<Choice<TopId>> = [
  { id: "hoodie", label: "Hoodie" },
  { id: "tee", label: "T-shirt" },
  { id: "jacket", label: "Jacket" },
];

export const GLASSES: ReadonlyArray<Choice<GlassesId>> = [
  { id: "none", label: "None" },
  { id: "round", label: "Round" },
  { id: "square", label: "Square" },
];

export const DEFAULT_DETAILS: AvatarDetails = {
  hair: "crop",
  hairColor: "espresso",
  top: "hoodie",
  glasses: "none",
  backpack: true,
  watch: true,
};

/** Module names in developer-avatar-v3.glb. */
export const BASE_MODULES = ["Body", "Hair_crop", "Top_hoodie", "Watch_smart", "Backpack_classic"] as const;
/** Module names in avatar-wardrobe.glb. */
export const WARDROBE_MODULES = [
  "Hair_buzz", "Hair_curls", "Hair_bob", "Hair_bun", "Top_tee", "Top_jacket", "Glasses_round", "Glasses_square",
] as const;

export type BaseModule = (typeof BASE_MODULES)[number];
export type WardrobeModule = (typeof WARDROBE_MODULES)[number];
export type AvatarModule = BaseModule | WardrobeModule;

const inWardrobe = (module: AvatarModule): module is WardrobeModule => (WARDROBE_MODULES as readonly string[]).includes(module);

/** The modules a look is made of. Without the wardrobe file, its pieces fall back to the default look. */
export function modulesFor(details: AvatarDetails, wardrobeLoaded: boolean): AvatarModule[] {
  const pick = (module: AvatarModule, fallback: AvatarModule | null) => (inWardrobe(module) && !wardrobeLoaded ? fallback : module);
  return [
    "Body" as const,
    pick(`Hair_${details.hair}`, "Hair_crop"),
    pick(`Top_${details.top}`, "Top_hoodie"),
    details.glasses === "none" ? null : pick(`Glasses_${details.glasses}`, null),
    details.backpack ? ("Backpack_classic" as const) : null,
    details.watch ? ("Watch_smart" as const) : null,
  ].filter((module) => module !== null);
}

export function needsWardrobe(details: AvatarDetails): boolean {
  return modulesFor(details, true).some(inWardrobe);
}

export function hairColorHex(id: HairColorId): string {
  return (HAIR_COLORS.find((c) => c.id === id) ?? HAIR_COLORS[0]!).hex;
}

function known<Id extends string>(choices: ReadonlyArray<Choice<Id>>, id: unknown, fallback: Id): Id {
  return choices.find((choice) => choice.id === id)?.id ?? fallback;
}

/** Guards persisted data: anything unknown or missing becomes the default. */
export function sanitizeDetails(value: unknown): AvatarDetails {
  const raw = (typeof value === "object" && value !== null ? value : {}) as Partial<Record<keyof AvatarDetails, unknown>>;
  return {
    hair: known(HAIR_STYLES, raw.hair, DEFAULT_DETAILS.hair),
    hairColor: known(HAIR_COLORS, raw.hairColor, DEFAULT_DETAILS.hairColor),
    top: known(TOPS, raw.top, DEFAULT_DETAILS.top),
    glasses: known(GLASSES, raw.glasses, DEFAULT_DETAILS.glasses),
    backpack: typeof raw.backpack === "boolean" ? raw.backpack : DEFAULT_DETAILS.backpack,
    watch: typeof raw.watch === "boolean" ? raw.watch : DEFAULT_DETAILS.watch,
  };
}

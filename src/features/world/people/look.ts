import { randomBetween } from "../../../three/utils/random";

export type Rig = "Man" | "Woman";

/** Metres walked during one cycle of the walk clip, at the size of the model: feet then do not slide. */
export const STRIDE: Record<Rig, number> = { Man: 1.72, Woman: 1.8 };

/** Length of the gestures in the model file, seconds. */
export const GESTURE_SECONDS = { Man: { Wave: 5 / 3, Talk: 1.25 }, Woman: { Wave: 25 / 12, Talk: 19 / 12 } } as const;

/** The colours of a person, in the order the model's vertices name them (SLOTS in scripts/assets/build-people.mjs). */
export interface Look {
  /** Mesh in city-people.glb; with `_Far` added, the simple one. */
  model: string;
  rig: Rig;
  scale: number;
  skin: string;
  hair: string;
  top: string;
  bottom: string;
}

const CASUAL_TOPS = ["#c9c3b4", "#7f93ad", "#a8483d", "#4f7a68", "#d1a04a", "#5b5f8f", "#8f6f8c", "#e2e4e6", "#3d4a5c", "#c27a56"];
const CASUAL_BOTTOMS = ["#2f3b4f", "#1f242d", "#5a5347", "#73675a", "#3f4d45", "#42577a"];
const SUITS = ["#1d222c", "#2a3346", "#3b3c40", "#4a4238", "#26352f"];
const DRESSES = ["#3f6f52", "#8c2f3d", "#2f4c7a", "#c08a3e", "#6b4a78", "#b9b2a6"];
const OUTDOOR = ["#5b5a3a", "#6a4b34", "#3e5560", "#7a6a45"];

interface Model {
  model: string;
  rig: Rig;
  tops: readonly string[];
  bottoms: readonly string[];
  /** How often this model is seen compared with the others. */
  share: number;
}

export const MODELS: readonly Model[] = [
  { model: "Man_Business", rig: "Man", tops: SUITS, bottoms: CASUAL_BOTTOMS, share: 1.2 },
  { model: "Man_Casual", rig: "Man", tops: CASUAL_TOPS, bottoms: CASUAL_BOTTOMS, share: 1.5 },
  { model: "Man_Hoodie", rig: "Man", tops: CASUAL_TOPS, bottoms: CASUAL_BOTTOMS, share: 1.3 },
  { model: "Man_Worker", rig: "Man", tops: CASUAL_TOPS, bottoms: ["#5a4a2c", "#39404a"], share: 0.4 },
  { model: "Man_Backpacker", rig: "Man", tops: OUTDOOR, bottoms: CASUAL_BOTTOMS, share: 0.8 },
  { model: "Woman_Casual", rig: "Woman", tops: CASUAL_TOPS, bottoms: CASUAL_BOTTOMS, share: 1.6 },
  { model: "Woman_Dress", rig: "Woman", tops: DRESSES, bottoms: DRESSES, share: 1.2 },
  { model: "Woman_Suit", rig: "Woman", tops: SUITS, bottoms: SUITS, share: 1.2 },
  { model: "Woman_Backpacker", rig: "Woman", tops: OUTDOOR, bottoms: CASUAL_BOTTOMS, share: 0.6 },
  { model: "Woman_Street", rig: "Woman", tops: CASUAL_TOPS, bottoms: ["#1f242d", "#2f3b4f", "#4a2f3a"], share: 0.5 },
];

const SKINS = ["#e6b892", "#d39f75", "#bd8458", "#96623d", "#6f4529", "#4c2f1e"];
const HAIRS = ["#1c1512", "#33221a", "#553523", "#8a5a33", "#b98f55", "#6d6a68", "#7b2f1f"];

const SHARES = MODELS.reduce((sum, m) => sum + m.share, 0);

export function createLook(random: () => number): Look {
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]!;
  let at = random() * SHARES;
  const model = MODELS.find((m) => (at -= m.share) < 0) ?? MODELS[0]!;
  return {
    model: model.model,
    rig: model.rig,
    scale: model.rig === "Man" ? randomBetween(random, 0.94, 1.06) : randomBetween(random, 0.88, 0.99),
    skin: pick(SKINS),
    hair: pick(HAIRS),
    top: pick(model.tops),
    bottom: pick(model.bottoms),
  };
}

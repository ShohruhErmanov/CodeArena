import { randomBetween } from "../../../three/utils/random";
import type { Season } from "../climate/season";

export type Rig = "Man" | "Woman";

/** Metres walked during one cycle of the walk clip, at the size of the model: feet then do not slide. */
export const STRIDE: Record<Rig, number> = { Man: 1.72, Woman: 1.8 };

/** The same for the run clip. Between these paces (m/s) a walk becomes a run; the run clip starts on the other foot. */
export const RUN_STRIDE: Record<Rig, number> = { Man: 2.5, Woman: 2.5 };
const RUN = { from: 2.3, to: 3.1 };
export const RUN_PHASE = 0.33;
export const runShare = (pace: number): number => Math.min(1, Math.max(0, (pace - RUN.from) / (RUN.to - RUN.from)));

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
  /** Colour of the beanie; without one the head is bare. */
  hat?: string;
  /** Bare arms, shoulders and waist; in the colour of the top they are long sleeves. Default: the skin. */
  arms?: string;
  /** Bare legs; in another colour they are trousers or tights. Default: the skin. */
  legs?: string;
}

const CASUAL_TOPS = ["#c9c3b4", "#7f93ad", "#a8483d", "#4f7a68", "#d1a04a", "#5b5f8f", "#8f6f8c", "#e2e4e6", "#3d4a5c", "#c27a56"];
const CASUAL_BOTTOMS = ["#2f3b4f", "#1f242d", "#5a5347", "#73675a", "#3f4d45", "#42577a"];
const SUITS = ["#1d222c", "#2a3346", "#3b3c40", "#4a4238", "#26352f"];
const DRESSES = ["#3f6f52", "#8c2f3d", "#2f4c7a", "#c08a3e", "#6b4a78", "#b9b2a6"];
const OUTDOOR = ["#5b5a3a", "#6a4b34", "#3e5560", "#7a6a45"];

const TIGHTS = ["#23252d", "#3a2f38", "#2c3443"];
const HATS = ["#a03a35", "#2f4a73", "#3f6b52", "#c9a13f", "#d9d6cf", "#54506e"];
/** Sweaters, shirts and T-shirts through the year; jackets and suits keep their own colours. */
const SEASON_TOPS: Record<Season, readonly string[]> = {
  winter: ["#3d4a5c", "#6e2f33", "#2f4b45", "#7a7168", "#4a3f5a", "#8b6a45", "#2b3140", "#9aa0a6"],
  spring: ["#a9c6d8", "#d9b7c4", "#b7cf9f", "#e4d8a8", "#c9c3b4", "#8fb0a2", "#7f93ad", "#e2e4e6"],
  summer: ["#f0ede4", "#f2c65a", "#6fb7c9", "#e58a6b", "#a9d38f", "#e2e4e6", "#d1637a", "#8fc3e8"],
  autumn: ["#a8573d", "#c08a3e", "#6b4a2f", "#7a5c3a", "#5f6b3f", "#8a3b36", "#c27a56", "#4f4a45"],
};
/** Share of people whose arms and legs are covered, and who wear a hat. */
const COVERED: Record<Season, number> = { winter: 1, spring: 0.55, summer: 0, autumn: 0.9 };
const HATTED: Record<Season, number> = { winter: 0.7, spring: 0, summer: 0, autumn: 0 };

interface Model {
  model: string;
  rig: Rig;
  tops: readonly string[];
  bottoms: readonly string[];
  /** How often this model is seen compared with the others. */
  share: number;
  /** What changes that in a season: 0 for clothes nobody would wear then. */
  seasons?: Partial<Record<Season, number>>;
  /** Wears `SEASON_TOPS` instead of its own. */
  seasonal?: boolean;
  /** Has no room for a hat. */
  hatless?: boolean;
}

export const MODELS: readonly Model[] = [
  { model: "Man_Business", rig: "Man", tops: SUITS, bottoms: CASUAL_BOTTOMS, share: 1.2, seasons: { summer: 0.5 } },
  { model: "Man_Casual", rig: "Man", tops: CASUAL_TOPS, bottoms: CASUAL_BOTTOMS, share: 1.5, seasonal: true, seasons: { winter: 0.5 } },
  { model: "Man_Hoodie", rig: "Man", tops: CASUAL_TOPS, bottoms: CASUAL_BOTTOMS, share: 1.3, seasonal: true, seasons: { winter: 1.6, autumn: 1.5, summer: 0.1 } },
  { model: "Man_Worker", rig: "Man", tops: CASUAL_TOPS, bottoms: ["#5a4a2c", "#39404a"], share: 0.4, hatless: true },
  { model: "Man_Backpacker", rig: "Man", tops: OUTDOOR, bottoms: CASUAL_BOTTOMS, share: 0.8 },
  { model: "Man_Summer", rig: "Man", tops: CASUAL_TOPS, bottoms: ["#8c2f3d", "#2f5f7a", "#3f6f52", "#c27a56"], share: 1.1, seasonal: true, seasons: { winter: 0, spring: 0, autumn: 0 } },
  { model: "Woman_Casual", rig: "Woman", tops: CASUAL_TOPS, bottoms: CASUAL_BOTTOMS, share: 1.6, seasonal: true, seasons: { winter: 0.6 } },
  { model: "Woman_Dress", rig: "Woman", tops: DRESSES, bottoms: DRESSES, share: 1.2, seasons: { winter: 0.25, autumn: 0.5, summer: 1.5 } },
  { model: "Woman_Suit", rig: "Woman", tops: SUITS, bottoms: SUITS, share: 1.2, seasons: { winter: 1.4, summer: 0.5 } },
  { model: "Woman_Backpacker", rig: "Woman", tops: OUTDOOR, bottoms: CASUAL_BOTTOMS, share: 0.6 },
  { model: "Woman_Street", rig: "Woman", tops: CASUAL_TOPS, bottoms: ["#1f242d", "#2f3b4f", "#4a2f3a"], share: 0.5, hatless: true, seasons: { winter: 0, autumn: 0.4 } },
];

const SKINS = ["#e6b892", "#d39f75", "#bd8458", "#96623d", "#6f4529", "#4c2f1e"];
const HAIRS = ["#1c1512", "#33221a", "#553523", "#8a5a33", "#b98f55", "#6d6a68", "#7b2f1f"];

/** Somebody dressed for the time of year. */
export function createLook(random: () => number, season: Season = "spring"): Look {
  const pick = (list: readonly string[]) => list[Math.floor(random() * list.length)]!;
  const shareOf = (m: Model) => m.share * (m.seasons?.[season] ?? 1);
  let at = random() * MODELS.reduce((sum, m) => sum + shareOf(m), 0);
  const model = MODELS.find((m) => (at -= shareOf(m)) < 0) ?? MODELS[0]!;
  const look: Look = {
    model: model.model,
    rig: model.rig,
    scale: model.rig === "Man" ? randomBetween(random, 0.94, 1.06) : randomBetween(random, 0.88, 0.99),
    skin: pick(SKINS),
    hair: pick(HAIRS),
    top: pick(model.seasonal ? SEASON_TOPS[season] : model.tops),
    bottom: pick(model.bottoms),
  };
  const [covered, hatted, hat, tights] = [random() < COVERED[season], random() < HATTED[season], pick(HATS), pick(TIGHTS)];
  if (covered) Object.assign(look, { arms: look.top, legs: model.model === "Woman_Dress" ? tights : look.bottom });
  if (hatted && !model.hatless) look.hat = hat;
  return look;
}

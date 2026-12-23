import { Color, Vector3 } from "three";
import { climate, shareOf } from "../climateState";
import { SEASONS, type Calendar, type Season } from "../season";
import type { SeasonPiece, Spot } from "./layout";

interface Greenery {
  leafA: string;
  leafB: string;
  /** How far the leaves have turned from the model's own green, and the share of them that is gone. */
  turn: number;
  loss: number;
  grass: readonly [number, number, number];
}

/** What the season does to the trees and lawns the city always has. */
const GREENERY: Record<Season, Greenery> = {
  winter: { leafA: "#6f6148", leafB: "#83796a", turn: 0.82, loss: 0.5, grass: [1.18, 0.86, 0.72] },
  spring: { leafA: "#7fb84a", leafB: "#a6cf66", turn: 0.45, loss: 0, grass: [1.02, 1.12, 0.92] },
  summer: { leafA: "#3f8f3c", leafB: "#5aa445", turn: 0.3, loss: 0, grass: [1, 1.02, 0.94] },
  autumn: { leafA: "#e0a02c", leafB: "#bf4f27", turn: 0.94, loss: 0.14, grass: [1.3, 1.02, 0.66] },
};

export interface SeasonLook {
  leafA: Color;
  leafB: Color;
  turn: number;
  loss: number;
  grass: Vector3;
}

/** During the first weeks of a season the look lies between the two. */
export function lookOf(calendar: Calendar): SeasonLook {
  const look: SeasonLook = { leafA: new Color(0, 0, 0), leafB: new Color(0, 0, 0), turn: 0, loss: 0, grass: new Vector3() };
  for (const season of SEASONS) {
    const share = shareOf(calendar, season);
    if (share === 0) continue;
    const { leafA, leafB, turn, loss, grass } = GREENERY[season];
    look.leafA.add(new Color(leafA).multiplyScalar(share));
    look.leafB.add(new Color(leafB).multiplyScalar(share));
    look.turn += turn * share;
    look.loss += loss * share;
    look.grass.addScaledVector(new Vector3(...grass), share);
  }
  return look;
}

/** Enough snow on the ground for a snowman and white crowns. */
const SNOWY = 0.3;

const seasonAt = ({ season, previous, turn }: Calendar, spot: Spot): Season => (spot.chance < turn ? season : previous);

/** What stands on a tree's spot now: each tree changes over on a day of its own within the turn of the season. */
export function treePiece(calendar: Calendar, spot: Spot, snowCover = climate.snowCover): SeasonPiece {
  // A second, independent number from the same chance.
  const variety = (spot.chance * 7.31) % 1;
  switch (seasonAt(calendar, spot)) {
    case "winter":
      return snowCover > SNOWY + variety * 0.4 ? "birch-snow" : "birch-bare";
    case "spring":
      return variety < 0.5 ? "cherry" : "birch";
    case "summer":
      return "birch";
    case "autumn":
      return variety < 0.55 ? "birch-gold" : "birch-amber";
  }
}

const FLOWERS: readonly SeasonPiece[] = ["flower-red", "flower-yellow", "flower-violet"];

export function flowerPiece(calendar: Calendar, spot: Spot): SeasonPiece | null {
  const season = seasonAt(calendar, spot);
  if (season === "winter" || season === "autumn") return null;
  return FLOWERS[Math.floor(((spot.chance * 5.7) % 1) * FLOWERS.length)]!;
}

/** Snow decides about these, not the date. */
export const bushPiece = (snowCover = climate.snowCover): SeasonPiece | null => (snowCover > SNOWY ? "bush-snow" : null);
export const snowmanPiece = (calendar: Calendar, snowCover = climate.snowCover): SeasonPiece | null =>
  calendar.season === "winter" && snowCover > SNOWY ? "snowman" : null;

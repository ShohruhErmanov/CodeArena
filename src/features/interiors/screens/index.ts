import type { InteriorId } from "../types";
import type { Ctx, Tile } from "./canvas";
import { drawExpressScreens, EXPRESS_TILES } from "./expressScreens";
import { drawHomeScreens, HOME_TILES } from "./homeScreens";
import { drawNodeScreens, NODE_TILES } from "./nodeScreens";

const HOME = { tiles: HOME_TILES, draw: drawHomeScreens };

export const SCREENS: Readonly<Record<InteriorId, { tiles: Readonly<Record<string, Tile>>; draw: (ctx: Ctx) => void }>> = {
  "nodejs-building": { tiles: NODE_TILES, draw: drawNodeScreens },
  "expressjs-building": { tiles: EXPRESS_TILES, draw: drawExpressScreens },
  "starter-home": HOME,
  "improved-apartment": HOME,
  "premium-apartment": HOME,
  "luxury-home": HOME,
};

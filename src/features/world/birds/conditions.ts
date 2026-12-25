import { nightShare } from "@/three/lighting/lightingConfig";
import { climateUniforms } from "@/three/materials/climateMaterial";
import { climate } from "../climate/climateState";

/** What of the hour and the weather matters to a bird. Shares from 0 to 1, wind in m/s. */
export interface Conditions {
  night: number;
  rain: number;
  snow: number;
  wind: number;
  windX: number;
  windZ: number;
  /** Share of the leaves that have fallen: nobody sits on leaves that are gone. */
  bare: number;
}
export const FAIR: Conditions = { night: 0, rain: 0, snow: 0, wind: 0, windX: 0, windZ: 0, bare: 0 };

/** From here on birds look for shelter, and keep off the tops of trees. */
export const RAINING = 0.2;
export const STORMY = 9;

export function readConditions(into: Conditions): Conditions {
  into.night = nightShare();
  into.rain = climate.rain;
  into.snow = climate.snowfall;
  into.windX = climate.windX;
  into.windZ = climate.windZ;
  into.wind = Math.hypot(climate.windX, climate.windZ);
  into.bare = climateUniforms.uLeafLoss.value;
  return into;
}

/** How fast the day of a bird goes by: how often it moves on, compared with a clear day. Never quite nothing. */
export const liveliness = ({ night, rain, snow, wind }: Conditions): number =>
  Math.max(0.07, (1 - 0.9 * night) * (1 - 0.6 * Math.min(1, rain * 1.4)) * (1 - 0.35 * snow) * (1 - 0.45 * Math.min(1, Math.max(0, wind - 6) / 9)));

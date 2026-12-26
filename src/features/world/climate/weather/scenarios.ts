import type { WeatherReport } from "./weather";

/**
 * Weather to try the streets in. Invented values, chosen by the player and always shown as such: the city's own weather is
 * the measured one. Amounts are typical ones for the words, not records of a day.
 */
export const SCENARIOS = ["clear", "cloudy", "lightRain", "heavyRain", "fog", "snow", "heavySnow", "slush", "ice"] as const;
export type Scenario = (typeof SCENARIOS)[number];

const DAY: Omit<WeatherReport, "isDay" | "observedAt"> = { condition: "clear", temperature: 18, rainRate: 0, snowRate: 0, snowDepth: 0, cloudCover: 0.05, windSpeed: 2, windDirection: 270, visibility: 30_000 };
const VALUES: Record<Scenario, Partial<WeatherReport>> = {
  clear: {},
  cloudy: { condition: "cloudy", temperature: 14, cloudCover: 0.95 },
  lightRain: { condition: "drizzle", temperature: 11, rainRate: 0.6, cloudCover: 0.95, visibility: 12_000 },
  heavyRain: { condition: "rain", temperature: 12, rainRate: 9, cloudCover: 1, windSpeed: 7, visibility: 4000 },
  fog: { condition: "fog", temperature: 5, cloudCover: 1, windSpeed: 0.5, visibility: 180 },
  snow: { condition: "snow", temperature: -3, snowRate: 0.6, snowDepth: 0.05, cloudCover: 1, visibility: 6000 },
  heavySnow: { condition: "snow", temperature: -6, snowRate: 3, snowDepth: 0.16, cloudCover: 1, windSpeed: 6, visibility: 1200 },
  slush: { condition: "sleet", temperature: 1, rainRate: 0.8, snowDepth: 0.05, cloudCover: 1, visibility: 5000 },
  // Rain that freezes on the road.
  ice: { condition: "drizzle", temperature: -2.5, rainRate: 0.7, cloudCover: 0.9, visibility: 9000 },
};

export const scenarioReport = (scenario: Scenario, now: number): WeatherReport => ({ ...DAY, ...VALUES[scenario], isDay: true, observedAt: now });

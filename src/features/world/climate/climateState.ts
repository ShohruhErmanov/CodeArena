import type { Calendar, Season } from "./season";
import type { WeatherReport } from "./weather/weather";

/** What the city shows of the weather. Shares from 0 to 1; wind in m/s towards +x (east) and +z (south). */
export interface Climate {
  cloud: number;
  fog: number;
  rain: number;
  snowfall: number;
  windX: number;
  windZ: number;
  /** Water on streets and roofs. */
  wetness: number;
  /** Snow lying on what faces the sky. */
  snowCover: number;
}

export const CALM: Climate = { cloud: 0, fog: 0, rain: 0, snowfall: 0, windX: 0, windZ: 0, wetness: 0, snowCover: 0 };

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The least of an effect when the sky is described as such but no amount was measured. */
const RAINY: Partial<Record<WeatherReport["condition"], number>> = { drizzle: 0.12, rain: 0.22, sleet: 0.15, thunderstorm: 0.5 };
const SNOWY: Partial<Record<WeatherReport["condition"], number>> = { snow: 0.2, sleet: 0.12 };

function coverOf({ snowDepth, snowRate, condition, temperature }: WeatherReport): number {
  const lying = snowDepth < 0.003 ? 0 : clamp(0.28 + (snowDepth / 0.1) * 0.72);
  // What is falling now stays only where it is cold; the measured depth follows hours later.
  const settling = temperature <= 1.5 && (snowRate > 0 || condition === "snow") ? clamp(0.35 + snowRate * 0.3) : 0;
  return Math.max(lying, settling);
}

/** The look a report asks for. Without one the sky is neutral: nothing falls that nobody measured. */
export function climateOf(report: WeatherReport | null): Climate {
  if (!report) return CALM;
  const { condition, rainRate, snowRate, visibility, windSpeed, windDirection, temperature } = report;
  const rain = Math.max(RAINY[condition] ?? 0, rainRate > 0 ? clamp(0.12 + 0.88 * Math.sqrt(rainRate / 8)) : 0);
  const snowfall = Math.max(SNOWY[condition] ?? 0, snowRate > 0 ? clamp(0.12 + 0.88 * Math.sqrt(snowRate / 2.5)) : 0);
  const falling = Math.max(rain, snowfall);
  const seen = visibility ?? Infinity;
  const fog = condition === "fog" ? clamp(1.05 - Math.min(seen, 1500) / 2500) : seen < 5000 ? 0.4 * (1 - seen / 5000) : 0;
  const snowCover = coverOf(report);
  const from = (windDirection * Math.PI) / 180;
  return {
    cloud: Math.max(report.cloudCover, falling > 0 ? 0.75 : 0),
    fog,
    rain,
    snowfall,
    windX: -Math.sin(from) * windSpeed,
    windZ: Math.cos(from) * windSpeed,
    wetness: Math.max(rain > 0 ? clamp(0.4 + rain) : 0, snowCover > 0 && temperature > 0.5 ? 0.4 : 0, fog * 0.25),
    snowCover,
  };
}

/** The sky changes within seconds; water and snow need minutes to gather and to go. */
const SKY_SECONDS = 7;
const RISE = { wetness: 30, snowCover: 240 };
const FALL = { wetness: 300, snowCover: 420 };
const SKY = ["cloud", "fog", "rain", "snowfall", "windX", "windZ"] as const;
const GROUND = ["wetness", "snowCover"] as const;
const CLOSE = 0.002;

/** Moves `now` towards `target`; returns whether anything still changes. */
export function stepClimate(now: Climate, target: Climate, seconds: number): boolean {
  let moving = false;
  const share = 1 - Math.exp(-seconds / SKY_SECONDS);
  for (const key of SKY) {
    if (now[key] === target[key]) continue;
    now[key] += (target[key] - now[key]) * share;
    if (Math.abs(now[key] - target[key]) < CLOSE) now[key] = target[key];
    moving = true;
  }
  for (const key of GROUND) {
    if (now[key] === target[key]) continue;
    const gap = target[key] - now[key];
    const step = seconds / (gap > 0 ? RISE : FALL)[key];
    now[key] = Math.abs(gap) <= step ? target[key] : now[key] + Math.sign(gap) * step;
    moving = true;
  }
  return moving;
}

/** The climate being drawn. Per-frame values: read them in useFrame, never from React state. */
export const climate: Climate = { ...CALM };

/** How much of a season is out in the streets. */
export function shareOf({ season, previous, turn }: Calendar, wanted: Season): number {
  return (season === wanted ? turn : 0) + (previous === wanted ? 1 - turn : 0);
}

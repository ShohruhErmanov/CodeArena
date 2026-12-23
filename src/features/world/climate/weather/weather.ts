/** What the sky is doing, in the city's own terms. Every provider translates its answer into this. */
export type WeatherCondition = "clear" | "partlyCloudy" | "cloudy" | "fog" | "drizzle" | "rain" | "sleet" | "snow" | "thunderstorm";

export interface WeatherReport {
  condition: WeatherCondition;
  /** °C. */
  temperature: number;
  /** Rain, drizzle and showers, mm per hour. */
  rainRate: number;
  /** Fresh snow, cm per hour. */
  snowRate: number;
  /** Snow lying on the ground, metres. */
  snowDepth: number;
  /** Share of the sky covered, 0 to 1. */
  cloudCover: number;
  /** m/s. */
  windSpeed: number;
  /** Where the wind comes from, degrees clockwise from north. */
  windDirection: number;
  /** Metres; null when the provider does not know. */
  visibility: number | null;
  isDay: boolean;
  /** The instant (epoch ms) the values are for. */
  observedAt: number;
}

export interface WeatherProvider {
  /** Name and page to credit next to the data. */
  credit: { name: string; url: string };
  /** Rejects when there is no complete, plausible answer: nothing is ever made up. */
  fetchCurrent: (signal: AbortSignal) => Promise<WeatherReport>;
}

const CONDITIONS: Record<WeatherCondition, true> = {
  clear: true, partlyCloudy: true, cloudy: true, fog: true, drizzle: true, rain: true, sleet: true, snow: true, thunderstorm: true,
};

const within = (value: unknown, low: number, high: number) => typeof value === "number" && value >= low && value <= high;

/** For what comes back from storage: another version of the app may have written it. */
export function isWeatherReport(value: unknown): value is WeatherReport {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<keyof WeatherReport, unknown>;
  return (
    typeof r.condition === "string" && Object.hasOwn(CONDITIONS, r.condition) &&
    within(r.temperature, -60, 60) && within(r.rainRate, 0, 500) && within(r.snowRate, 0, 100) && within(r.snowDepth, 0, 10) &&
    within(r.cloudCover, 0, 1) && within(r.windSpeed, 0, 100) && within(r.windDirection, 0, 360) &&
    (r.visibility === null || within(r.visibility, 0, 1e6)) && typeof r.isDay === "boolean" && within(r.observedAt, 0, Number.MAX_SAFE_INTEGER)
  );
}

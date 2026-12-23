import { isWeatherReport, type WeatherCondition, type WeatherProvider, type WeatherReport } from "./weather";

const FIELDS = [
  "temperature_2m", "is_day", "rain", "showers", "snowfall", "snow_depth", "weather_code", "cloud_cover", "wind_speed_10m", "wind_direction_10m", "visibility",
] as const;

/** Tashkent. No key and nothing about the reader is sent. */
export const OPEN_METEO_URL = `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: "41.2995",
  longitude: "69.2401",
  timezone: "Asia/Tashkent",
  timeformat: "unixtime",
  wind_speed_unit: "ms",
  current: FIELDS.join(","),
})}`;

/** WMO weather interpretation codes, as Open-Meteo documents them. */
function conditionOf(code: number, cloudCover: number): WeatherCondition | null {
  if (code <= 3) {
    if (cloudCover >= 0.8) return "cloudy";
    return cloudCover >= 0.25 ? "partlyCloudy" : "clear";
  }
  if (code === 45 || code === 48) return "fog";
  if (code === 56 || code === 57 || code === 66 || code === 67) return "sleet";
  if (code >= 51 && code <= 55) return "drizzle";
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 && code <= 99) return "thunderstorm";
  return null;
}

/** Turns an answer into a report, or throws. */
export function readOpenMeteo(body: unknown): WeatherReport {
  const current = (body as { current?: unknown } | null)?.current;
  if (typeof current !== "object" || current === null) throw new Error("Open-Meteo: no current weather");
  const values = current as Record<string, unknown>;
  const number = (field: string): number => {
    const value = values[field];
    if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`Open-Meteo: ${field} is missing`);
    return value;
  };
  // Amounts are sums over the interval before `time`.
  const perHour = 3600 / number("interval");
  const cloudCover = number("cloud_cover") / 100;
  const report = {
    condition: conditionOf(number("weather_code"), cloudCover),
    temperature: number("temperature_2m"),
    rainRate: (number("rain") + number("showers")) * perHour,
    snowRate: number("snowfall") * perHour,
    snowDepth: number("snow_depth"),
    cloudCover,
    windSpeed: number("wind_speed_10m"),
    windDirection: number("wind_direction_10m"),
    visibility: typeof values.visibility === "number" ? values.visibility : null,
    isDay: number("is_day") === 1,
    observedAt: number("time") * 1000,
  };
  if (!isWeatherReport(report)) throw new Error("Open-Meteo: implausible values");
  return report;
}

/** https://open-meteo.com: data under CC BY 4.0, free for non-commercial use (docs/3d/CLIMATE.md). */
export const openMeteo: WeatherProvider = {
  credit: { name: "Open-Meteo.com", url: "https://open-meteo.com/" },
  async fetchCurrent(signal) {
    const response = await fetch(OPEN_METEO_URL, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    return readOpenMeteo(await response.json());
  },
};

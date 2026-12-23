// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OPEN_METEO_URL, readOpenMeteo } from "./openMeteo";
import { isWeatherReport } from "./weather";

const MINUTE = 60_000;
/** A real answer of 23 December 2026. */
const CURRENT = {
  time: 1798021800, interval: 900, temperature_2m: -2.4, is_day: 1, rain: 0, showers: 0, snowfall: 0, snow_depth: 0.02, weather_code: 0, cloud_cover: 0,
  wind_speed_10m: 0.43, wind_direction_10m: 324, visibility: 35820,
};
const answer = (values: Partial<Record<keyof typeof CURRENT, unknown>> = {}) => ({ current: { ...CURRENT, ...values } });

describe("Open-Meteo", () => {
  it("asks for Tashkent and for nothing about the reader", () => {
    const { searchParams, protocol } = new URL(OPEN_METEO_URL);
    expect(protocol).toBe("https:");
    expect([searchParams.get("latitude"), searchParams.get("longitude"), searchParams.get("timezone")]).toEqual(["41.2995", "69.2401", "Asia/Tashkent"]);
  });

  it("translates an answer, with amounts per hour", () => {
    expect(readOpenMeteo(answer())).toEqual({
      condition: "clear", temperature: -2.4, rainRate: 0, snowRate: 0, snowDepth: 0.02, cloudCover: 0, windSpeed: 0.43, windDirection: 324, visibility: 35820, isDay: true, observedAt: 1798021800000,
    });
    expect(readOpenMeteo(answer({ rain: 0.5, showers: 0.25, weather_code: 63 }))).toMatchObject({ condition: "rain", rainRate: 3 });
  });

  it.each([[0, 10, "clear"], [2, 45, "partlyCloudy"], [3, 100, "cloudy"], [45, 100, "fog"], [53, 90, "drizzle"], [66, 90, "sleet"], [81, 90, "rain"], [75, 100, "snow"], [86, 100, "snow"], [95, 100, "thunderstorm"]])(
    "reads weather code %i as expected", (weather_code, cloud_cover, condition) => {
      expect(readOpenMeteo(answer({ weather_code, cloud_cover })).condition).toBe(condition);
    },
  );

  it("refuses what is missing or impossible instead of guessing", () => {
    expect(() => readOpenMeteo(null)).toThrow();
    expect(() => readOpenMeteo({ current: {} })).toThrow();
    expect(() => readOpenMeteo(answer({ temperature_2m: "warm" }))).toThrow();
    expect(() => readOpenMeteo(answer({ temperature_2m: 400 }))).toThrow();
    expect(() => readOpenMeteo(answer({ weather_code: 42 }))).toThrow();
    expect(readOpenMeteo(answer({ visibility: null })).visibility).toBeNull();
    expect(isWeatherReport({ condition: "toString" })).toBe(false);
  });
});

describe("the weather store", () => {
  const fetched = vi.fn<typeof fetch>();
  const respond = (values?: Parameters<typeof answer>[0]) => fetched.mockImplementation(() => Promise.resolve(new Response(JSON.stringify(answer(values)))));
  const T0 = 1798021800000;

  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    fetched.mockReset();
    vi.stubGlobal("fetch", fetched);
  });
  /** A page that has just been opened. */
  const open = async () => (await import("./weatherStore")).useWeather;

  it("asks once and then leaves the provider alone until new values can be there", async () => {
    respond();
    const weather = await open();
    const wait = await weather.getState().refresh(T0);
    expect(wait).toBeGreaterThanOrEqual(10 * MINUTE);
    expect(wait).toBeLessThanOrEqual(15 * MINUTE);
    await weather.getState().refresh(T0 + 5 * MINUTE);
    expect(fetched).toHaveBeenCalledTimes(1);
    await weather.getState().refresh(T0 + wait);
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("asks at once when the reader comes back, but not twice in a minute", async () => {
    respond();
    const weather = await open();
    await weather.getState().refresh(T0);
    await weather.getState().refresh(T0 + 20_000, true);
    expect(fetched).toHaveBeenCalledTimes(1);
    await weather.getState().refresh(T0 + 3 * MINUTE, true);
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("shares one running request", async () => {
    respond();
    const weather = await open();
    await Promise.all([weather.getState().refresh(T0), weather.getState().refresh(T0)]);
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("keeps the last real weather when the provider fails, and tries again soon, then ever later", async () => {
    respond({ rain: 1, weather_code: 61 });
    const weather = await open();
    await weather.getState().refresh(T0);
    const { report } = weather.getState();
    fetched.mockRejectedValue(new TypeError("offline"));
    let now = T0 + 12 * MINUTE;
    const waits: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const wait = await weather.getState().refresh(now);
      waits.push(wait);
      now += wait;
    }
    expect(weather.getState().report).toBe(report);
    expect(waits[0]).toBeLessThanOrEqual(MINUTE);
    expect(waits).toEqual([...waits].sort((a, b) => a - b));
    respond({ weather_code: 3, cloud_cover: 100 });
    await weather.getState().refresh(now);
    expect(weather.getState()).toMatchObject({ failures: 0, report: { condition: "cloudy" } });
  });

  it("has no weather at all when there never was an answer", async () => {
    fetched.mockImplementation(() => Promise.resolve(new Response("busy", { status: 503 })));
    const weather = await open();
    await weather.getState().refresh(T0);
    expect(weather.getState()).toMatchObject({ report: null, failures: 1 });
  });

  it("starts from the cache after a reload, and forgets it when it is too old or broken", async () => {
    respond();
    await (await open()).getState().refresh(T0);
    vi.resetModules();
    const again = await open();
    await again.getState().refresh(T0 + 4 * MINUTE);
    expect(again.getState().report?.temperature).toBe(-2.4);
    expect(fetched).toHaveBeenCalledTimes(1);

    fetched.mockRejectedValue(new TypeError("offline"));
    vi.resetModules();
    const nextDay = await open();
    await nextDay.getState().refresh(T0 + 24 * 60 * MINUTE);
    expect(nextDay.getState().report).toBeNull();

    localStorage.setItem("codearena.weather", JSON.stringify({ state: { report: { condition: "snow" }, fetchedAt: T0 } }));
    vi.resetModules();
    const broken = await open();
    await broken.getState().refresh(T0 + MINUTE);
    expect(broken.getState().report).toBeNull();
  });
});

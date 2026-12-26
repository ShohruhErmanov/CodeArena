// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useLocaleStore } from "@/i18n";
import { useCalendar } from "./calendarStore";
import { useWeather } from "./weather/weatherStore";
import { WeatherBadge } from "./WeatherBadge";

const MINUTE = 60_000;
const NOW = Date.parse("2026-12-23T12:00:00+05:00");
const fetched = vi.fn<typeof fetch>();
let app: Root;
let host: HTMLElement;
let hidden = false;

const respond = () =>
  fetched.mockImplementation(() =>
    Promise.resolve(new Response(JSON.stringify({
      current: {
        time: Date.now() / 1000, interval: 900, temperature_2m: -3.6, is_day: 1, rain: 0, showers: 0, snowfall: 0.2, snow_depth: 0.04, weather_code: 73, cloud_cover: 100,
        wind_speed_10m: 2, wind_direction_10m: 90, visibility: 5000,
      },
    }))),
  );
const pass = (time: number) => act(async () => void (await vi.advanceTimersByTimeAsync(time)));
const show = (visible: boolean) =>
  act(async () => {
    hidden = !visible;
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
  });

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", fetched);
  vi.useFakeTimers({ now: NOW });
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  localStorage.clear();
  hidden = false;
  fetched.mockReset();
  useWeather.setState({ report: null, fetchedAt: 0, failures: 0, lastTry: 0 });
  useLocaleStore.setState({ locale: "en" });
  host = document.createElement("div");
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const mount = async () => {
  await act(async () => app.render(<WeatherBadge />));
  await pass(0);
};

it("shows temperature, condition, season and where the data is from", async () => {
  respond();
  await mount();
  expect(host.textContent).toMatch(/-4°C.*Snow.*Winter.*Open-Meteo/);
  expect(host.querySelector("a")?.href).toBe("https://open-meteo.com/");
  expect(useCalendar.getState()).toMatchObject({ season: "winter", newYear: true });
});

it("never invents weather, but knows the season, when there is no answer", async () => {
  fetched.mockRejectedValue(new TypeError("offline"));
  await mount();
  expect(host.textContent).toContain("Weather unavailable");
  expect(host.textContent).toContain("Winter");
  expect(host.textContent).not.toContain("°C");
  // It recovers by itself.
  respond();
  await pass(2 * MINUTE);
  expect(host.textContent).toContain("-4°C");
});

it("says how old the weather is once it no longer is that of this moment", async () => {
  respond();
  await mount();
  fetched.mockRejectedValue(new TypeError("offline"));
  await pass(60 * MINUTE);
  expect(host.textContent).toMatch(/-4°C.*as of 12:00/);
});

it("lets the player try other weather and seasons, says that it is a trial, and goes back", async () => {
  respond();
  await mount();
  const press = (name: string) => act(async () => [...host.querySelectorAll("button")].find((b) => b.textContent === name || b.ariaLabel === name)!.click());
  await press("Try other weather and seasons");
  await press("Heavy rain");
  await press("Summer");
  expect(host.textContent).toMatch(/12°C.*Rain.*Summer.*trial/);
  // Invented weather is not credited to the weather service.
  expect(host.querySelector("a")).toBeNull();
  await press("Tashkent now");
  await press("Today's");
  expect(host.textContent).toMatch(/-4°C.*Snow.*Winter.*Open-Meteo/);
});

it("asks nothing in a hidden tab and asks at once on return", async () => {
  respond();
  await mount();
  await show(false);
  await pass(60 * MINUTE);
  expect(fetched).toHaveBeenCalledTimes(1);
  await show(true);
  expect(fetched).toHaveBeenCalledTimes(2);
});

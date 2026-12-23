import { MathUtils } from "three";
import { create } from "zustand";
import { lighting, lightModes, mixLighting, type LightMode, type LightRig } from "./atmosphere";
import { PERIOD, tashkentPeriod } from "./tashkentTime";
import { CLEAR_SKY, underSky, type SkyWeather } from "./skyWeather";

/** How long dawn and dusk take, from 06:00 and 18:00 on. */
export const FADE = 60_000;
/** Timers stop while a computer sleeps, so the clock is read again at least this often. */
const RECHECK = 60_000;

interface CityLightState {
  mode: LightMode;
  /** Dawn or dusk under way: the look it leaves and the instant it began. Null when the light is settled. */
  fade: { from: LightMode; start: number } | null;
  /** Start of the Tashkent day or night last applied, so a sky chosen by hand stays until the next sunrise or sunset. */
  period: number;
  cycle: () => void;
  /** Applies the Tashkent time; returns the milliseconds until it is worth asking again. */
  follow: (now: number) => number;
}

const fadeFrom = (from: LightMode, to: LightMode, start: number, now: number) => (from !== to && now - start < FADE ? { from, start } : null);

function opening(now: number) {
  const { mode, start } = tashkentPeriod(now);
  return { mode, period: start, fade: fadeFrom(mode === "day" ? "night" : "day", mode, start, now) };
}

export const useCityLight = create<CityLightState>((set, get) => ({
  ...opening(Date.now()),
  cycle: () => set(({ mode }) => ({ mode: lightModes[(lightModes.indexOf(mode) + 1) % lightModes.length]!, fade: null })),
  follow: (now) => {
    const { mode, start } = tashkentPeriod(now);
    const last = get();
    if (start !== last.period) set({ mode, period: start, fade: fadeFrom(last.mode, mode, start, now) });
    else if (last.fade && now - start >= FADE) set({ fade: null });
    const next = get().fade ? start + FADE : start + PERIOD;
    return Math.min(RECHECK, next - now);
  },
}));

function clearLighting(): LightRig {
  const { mode, fade } = useCityLight.getState();
  if (!fade) return lighting[mode];
  return mixLighting(lighting[fade.from], lighting[mode], MathUtils.smoothstep(Date.now() - fade.start, 0, FADE));
}

/** 0 by day, 1 at night, in between at dawn and dusk; whatever the weather. */
export const nightShare = (): number => clearLighting().stars;

let sky: SkyWeather = CLEAR_SKY;
const last: { clear: LightRig | null; sky: SkyWeather; rig: LightRig } = { clear: null, sky, rig: lighting.day };

/** The weather and the season tint the light of the hour; pass a new object for every change. */
export function setSkyWeather(weather: SkyWeather): void {
  sky = weather;
}

/** The city's light at this moment: the hour under the weather. The same object for as long as neither changes. */
export function currentLighting(): LightRig {
  const clear = clearLighting();
  if (clear !== last.clear || sky !== last.sky) Object.assign(last, { clear, sky, rig: underSky(clear, sky) });
  return last.rig;
}

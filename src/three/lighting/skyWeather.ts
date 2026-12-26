import { Color, MathUtils } from "three";
import type { LightRig } from "./atmosphere";

/** What the weather and the season do to the light. All shares from 0 to 1. */
export interface SkyWeather {
  cloud: number;
  fog: number;
  /** Rain or snow in the air shortens the view a little. */
  precipitation: number;
  /** Snow on the ground throws the light of the night back. */
  snow: number;
  /** How much of each season is in the light. */
  winter: number;
  summer: number;
  autumn: number;
}

export const CLEAR_SKY: SkyWeather = { cloud: 0, fog: 0, precipitation: 0, snow: 0, winter: 0, summer: 0, autumn: 0 };

/** Up to this far something is still seen in the thickest fog, metres: enough for the buildings around the player. */
export const FOG_FAR = 120;
const FOG_NEAR = 2;

const { lerp, smoothstep } = MathUtils;
const hex = (color: Color) => `#${color.getHexString()}`;
const brightness = (c: Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;

/** Colour of a closed cloud layer: the middle of the clear sky with little of its colour left. */
function overcastOf(rig: LightRig): Color {
  const middle = new Color(rig.sky[2]!.color).lerp(new Color(rig.sky[3]!.color), 0.4);
  const grey = Math.max(brightness(middle), 0.36 * (1 - rig.stars));
  return middle.lerp(new Color(grey * 0.94, grey * 0.99, grey * 1.07), 0.82);
}

/** The light of the hour as it reaches a city under this sky. Returns the rig itself when there is nothing to change. */
export function underSky(rig: LightRig, sky: SkyWeather): LightRig {
  if (Object.values(sky).every((share) => share === 0)) return rig;
  // Scattered clouds leave the sun alone; from about half the sky on, they close in front of it.
  const closed = smoothstep(sky.cloud, 0.45, 1);
  const veiled = Math.max(closed, sky.fog * 0.9);
  const overcast = overcastOf(rig);
  const horizon = new Color(rig.fog.color).lerp(overcast, veiled * 0.85);
  const daylight = 1 - rig.stars;
  const key = new Color(rig.key.color)
    .lerp(new Color("#dfe9ff"), sky.winter * 0.45 * daylight)
    .lerp(new Color("#ffd49a"), sky.autumn * 0.22 * daylight)
    .lerp(overcast, veiled * 0.3);
  const seasonal = 1 + daylight * (0.07 * sky.summer - 0.1 * sky.winter);
  const thick = Math.max(sky.fog, sky.precipitation * 0.3);
  // Clouds that rain or snow are thicker than others; lying snow makes up for it.
  const heavy = 1 - 0.2 * sky.precipitation * (1 - 0.7 * sky.snow) * daylight;
  return {
    ...rig,
    sky: rig.sky.map(({ at, color }) => {
      const low = 1 - smoothstep(at, 0, 0.5);
      return { at, color: hex(new Color(color).lerp(overcast, veiled * 0.9).lerp(horizon, sky.fog * (0.45 + 0.55 * low))) };
    }),
    // A closed sky lights from everywhere; over snow even more so.
    skyStrength: rig.skyStrength * (1 + 0.1 * closed) * (1 + sky.snow * (0.12 * daylight + 0.4 * rig.stars)),
    key: { ...rig.key, color: hex(key), intensity: rig.key.intensity * seasonal * (1 - 0.74 * closed) * (1 - 0.65 * sky.fog) },
    fog: { color: hex(horizon), near: lerp(rig.fog.near, FOG_NEAR, thick), far: lerp(rig.fog.far, FOG_FAR, thick ** 0.6) },
    exposure: rig.exposure * (1 + (0.03 + 0.09 * rig.stars) * closed) * heavy,
    haze: rig.haze * (1 - closed),
    stars: rig.stars * (1 - closed) * (1 - 0.8 * sky.fog),
    disc: (1 - closed) * (1 - sky.fog),
    clouds: sky.cloud * (1 - sky.fog),
    cloudColor: hex(new Color(rig.cloudColor).lerp(overcast, closed * 0.8)),
  };
}

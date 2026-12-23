import { afterEach, describe, expect, it } from "vitest";
import { lighting } from "@/three/lighting/atmosphere";
import { currentLighting, setSkyWeather, useCityLight } from "@/three/lighting/lightingConfig";
import { CLEAR_SKY, FOG_FAR, underSky } from "@/three/lighting/skyWeather";
import { CALM, climateOf, stepClimate } from "./climateState";
import type { WeatherReport } from "./weather/weather";

const report = (values: Partial<WeatherReport>): WeatherReport => ({
  condition: "clear", temperature: 10, rainRate: 0, snowRate: 0, snowDepth: 0, cloudCover: 0, windSpeed: 0, windDirection: 0, visibility: 30_000, isDay: true, observedAt: 0, ...values,
});

describe("the climate a report asks for", () => {
  it("is calm without a report: nothing is made up", () => {
    expect(climateOf(null)).toEqual(CALM);
  });

  it("does not whiten the city because it is cold", () => {
    expect(climateOf(report({ temperature: -12 }))).toMatchObject({ snowCover: 0, snowfall: 0 });
  });

  it("rains harder the more is measured", () => {
    const rates = [0.3, 2, 8].map((rainRate) => climateOf(report({ condition: "rain", rainRate, cloudCover: 1 })));
    expect(rates[0]!.rain).toBeLessThan(rates[1]!.rain);
    expect(rates[1]!.rain).toBeLessThan(rates[2]!.rain);
    expect(rates[2]!.rain).toBe(1);
    expect(rates.every((r) => r.wetness > 0.5 && r.snowfall === 0)).toBe(true);
  });

  it("covers the ground by the measured depth, and where snow falls in the cold", () => {
    expect(climateOf(report({ snowDepth: 0.02 })).snowCover).toBeCloseTo(0.42, 1);
    expect(climateOf(report({ snowDepth: 0.2 })).snowCover).toBe(1);
    expect(climateOf(report({ condition: "snow", snowRate: 1, temperature: -2 })).snowCover).toBeGreaterThan(0.6);
    expect(climateOf(report({ condition: "snow", snowRate: 1, temperature: 4 })).snowCover).toBe(0);
  });

  it("thickens the fog as the visibility drops", () => {
    const fog = (visibility: number) => climateOf(report({ condition: "fog", visibility })).fog;
    expect(fog(100)).toBeGreaterThan(fog(900));
    expect(fog(900)).toBeGreaterThan(0.4);
    expect(climateOf(report({ visibility: 25_000 })).fog).toBe(0);
  });

  it("blows away from where the wind comes", () => {
    const [north, west] = [0, 270].map((windDirection) => climateOf(report({ windSpeed: 5, windDirection })));
    expect(north!.windZ).toBeCloseTo(5);
    expect(north!.windX).toBeCloseTo(0);
    expect(west!.windX).toBeCloseTo(5);
  });
});

describe("the way there", () => {
  const snowy = climateOf(report({ condition: "snow", snowRate: 2, snowDepth: 0.1, temperature: -3, cloudCover: 1, windSpeed: 3, windDirection: 300 }));

  it("lets snow gather over minutes and arrives in the end", () => {
    const now = { ...CALM };
    stepClimate(now, snowy, 10);
    expect(now.snowfall).toBeGreaterThan(0.5);
    expect(now.snowCover).toBeLessThan(0.06);
    let moving = true;
    for (let i = 0; i < 500 && moving; i += 1) moving = stepClimate(now, snowy, 1);
    expect(moving).toBe(false);
    expect(now).toEqual(snowy);
  });

  it("does not jump, whatever the frame time", () => {
    const [slow, fast] = [{ ...CALM }, { ...CALM }];
    stepClimate(slow, snowy, 1);
    for (let i = 0; i < 60; i += 1) stepClimate(fast, snowy, 1 / 60);
    expect(fast.cloud).toBeCloseTo(slow.cloud, 5);
    expect(fast.snowCover).toBeCloseTo(slow.snowCover, 5);
  });
});

describe("the light under the weather", () => {
  afterEach(() => {
    setSkyWeather(CLEAR_SKY);
    useCityLight.setState({ mode: "day", fade: null });
  });

  it("leaves a clear sky exactly as the hour made it", () => {
    for (const rig of Object.values(lighting)) expect(underSky(rig, CLEAR_SKY)).toBe(rig);
  });

  it("dims the sun and hides it and the stars behind clouds", () => {
    const [day, night] = [lighting.day, lighting.night].map((rig) => underSky(rig, { ...CLEAR_SKY, cloud: 1 }));
    expect(day!.key.intensity).toBeLessThan(lighting.day.key.intensity * 0.5);
    expect(day!.disc).toBe(0);
    expect(night!.stars).toBe(0);
    // Night stays night.
    expect(night!.key.intensity).toBeLessThan(day!.key.intensity);
    expect(underSky(lighting.day, { ...CLEAR_SKY, cloud: 0.3 }).key.intensity).toBe(lighting.day.key.intensity);
  });

  it("keeps the buildings around the player in sight in the thickest fog", () => {
    expect(underSky(lighting.day, { ...CLEAR_SKY, fog: 1 }).fog.far).toBe(FOG_FAR);
    expect(FOG_FAR).toBeGreaterThanOrEqual(100);
  });

  it("returns the same light until the hour or the weather changes, also at dusk", () => {
    useCityLight.setState({ mode: "day", fade: null });
    setSkyWeather({ ...CLEAR_SKY, cloud: 0.8 });
    const cloudy = currentLighting();
    expect(currentLighting()).toBe(cloudy);
    setSkyWeather({ ...CLEAR_SKY, cloud: 0.9 });
    expect(currentLighting()).not.toBe(cloudy);
    useCityLight.setState({ mode: "night" });
    expect(currentLighting().sky).not.toEqual(cloudy.sky);
  });
});

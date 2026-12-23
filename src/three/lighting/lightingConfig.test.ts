import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSkyMaterial, lighting, lightModes, mixLighting, paintSky } from "./atmosphere";
import { currentLighting, FADE, useCityLight } from "./lightingConfig";
import { tashkentPeriod } from "./tashkentTime";

describe("city light modes", () => {
  it("cycles through the three skies and returns to daylight", () => {
    useCityLight.setState({ mode: "day", fade: null });
    for (const mode of lightModes) {
      expect(useCityLight.getState().mode).toBe(mode);
      useCityLight.getState().cycle();
    }
    expect(useCityLight.getState().mode).toBe("day");
  });

  it.each(lightModes)("aligns the %s sky, shadow direction and reflection map", (mode) => {
    const sky = createSkyMaterial(lighting[mode]);
    const rig = lighting[mode];
    expect(sky.uniforms.keyDirection?.value).toEqual(rig.key.offset);
    expect(sky.uniforms.stopColors?.value).toHaveLength(rig.sky.length);
    expect(sky.uniforms.strength?.value).toBe(rig.skyStrength);
    expect(rig.fog.far).toBeGreaterThan(rig.fog.near);
    sky.dispose();
  });
});

/** An instant given as Tashkent wall time (UTC+5). */
const at = (time: string, day = "2026-12-23") => Date.parse(`${day}T${time}+05:00`);

describe("Tashkent time", () => {
  it.each([
    ["07:00:00", "day"],
    ["12:00:00", "day"],
    ["17:00:00", "day"],
    ["17:59:59", "day"],
    ["18:00:00", "night"],
    ["22:00:00", "night"],
    ["00:00:00", "night"],
    ["03:00:00", "night"],
    ["05:59:59", "night"],
    ["06:00:00", "day"],
  ] as const)("is at %s %s", (time, mode) => {
    expect(tashkentPeriod(at(time)).mode).toBe(mode);
  });

  it("reads Asia/Tashkent, not UTC or the zone of the computer", () => {
    for (const tz of ["UTC", "America/Los_Angeles", "Asia/Tokyo"]) {
      vi.stubEnv("TZ", tz);
      expect(tashkentPeriod(Date.parse("2026-12-23T01:00:00Z")).mode).toBe("day"); // 06:00 in Tashkent
      expect(tashkentPeriod(Date.parse("2026-07-01T13:00:00Z")).mode).toBe("night"); // 18:00, summer
    }
    vi.unstubAllEnvs();
  });

  it("knows when the current day or night began, also after midnight", () => {
    expect(tashkentPeriod(at("12:30:15")).start).toBe(at("06:00:00"));
    expect(tashkentPeriod(at("03:00:00")).start).toBe(at("18:00:00", "2026-12-22"));
  });
});

describe("city light on Tashkent time", () => {
  const follow = (time: string, day?: string) => {
    vi.setSystemTime(at(time, day));
    return useCityLight.getState().follow(Date.now());
  };
  const state = () => useCityLight.getState();

  beforeEach(() => {
    vi.useFakeTimers();
    useCityLight.setState({ period: 0 });
    follow("12:00:00");
  });
  afterEach(() => vi.useRealTimers());

  it("starts in the right light, without a fade", () => {
    expect(state()).toMatchObject({ mode: "day", fade: null });
    expect(currentLighting()).toBe(lighting.day);
  });

  it("goes from day to night in a minute from 18:00 on, then settles", () => {
    follow("17:59:59");
    expect(state().mode).toBe("day");
    follow("18:00:00");
    expect(state()).toMatchObject({ mode: "night", fade: { from: "day" } });
    expect(currentLighting().exposure).toBeCloseTo(lighting.day.exposure);
    vi.setSystemTime(at("18:00:30"));
    expect(currentLighting().exposure).toBeCloseTo((lighting.day.exposure + lighting.night.exposure) / 2);
    expect(follow("18:01:00")).toBeGreaterThan(0);
    expect(state().fade).toBeNull();
    expect(currentLighting()).toBe(lighting.night);
  });

  it("goes from night to day at 06:00", () => {
    follow("22:00:00");
    follow("06:00:10", "2026-12-24");
    expect(state()).toMatchObject({ mode: "day", fade: { from: "night" } });
  });

  it("is simply right when the tab comes back hours later", () => {
    follow("21:00:00");
    expect(state()).toMatchObject({ mode: "night", fade: null });
  });

  it("asks again at the next change, and at least once a minute", () => {
    expect(follow("12:00:00")).toBe(60_000);
    expect(follow("17:59:50")).toBe(10_000);
    expect(follow("18:00:20")).toBe(40_000);
  });

  it("keeps a sky chosen by hand until the next sunrise or sunset", () => {
    state().cycle();
    follow("15:00:00");
    expect(state().mode).toBe("golden");
    follow("18:00:05");
    expect(state()).toMatchObject({ mode: "night", fade: { from: "golden" } });
    state().cycle();
    expect(state()).toMatchObject({ mode: "day", fade: null });
  });

  it("changes nothing between two sunrises or sunsets", () => {
    const listener = vi.fn();
    const stop = useCityLight.subscribe(listener);
    follow("13:00:00");
    follow("17:00:00");
    stop();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("dawn and dusk", () => {
  it("begin and end exactly at the existing looks", () => {
    expect(lighting.day).toMatchObject(mixLighting(lighting.day, lighting.night, 0));
    expect(mixLighting(lighting.day, lighting.night, 1)).toEqual(lighting.night);
    expect(FADE).toBe(60_000);
  });

  it("repaint a sky as if it had been made that way", () => {
    const [painted, made] = [createSkyMaterial(lighting.day), createSkyMaterial(lighting.night)];
    paintSky(painted, lighting.night);
    expect(painted.uniforms).toEqual(made.uniforms);
    painted.dispose();
    made.dispose();
  });
});

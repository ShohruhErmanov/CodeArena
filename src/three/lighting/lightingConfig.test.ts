import { describe, expect, it } from "vitest";
import { createSkyMaterial, lighting, lightModes } from "./atmosphere";
import { useCityLight } from "./lightingConfig";

describe("city light modes", () => {
  it("cycles through the three skies and returns to daylight", () => {
    for (const mode of lightModes) {
      expect(useCityLight.getState().mode).toBe(mode);
      useCityLight.getState().cycle();
    }
    expect(useCityLight.getState().mode).toBe("day");
  });

  it.each(lightModes)("aligns the %s sky, shadow direction and reflection map", (mode) => {
    const sky = createSkyMaterial(mode);
    const rig = lighting[mode];
    expect(sky.uniforms.keyDirection?.value).toEqual(rig.key.offset);
    expect(sky.uniforms.stopColors?.value).toHaveLength(rig.sky.length);
    expect(sky.uniforms.strength?.value).toBe(rig.skyStrength);
    expect(rig.fog.far).toBeGreaterThan(rig.fog.near);
    sky.dispose();
  });
});

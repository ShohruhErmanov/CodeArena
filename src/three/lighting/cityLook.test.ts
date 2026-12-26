import { ShaderChunk } from "three";
import { describe, expect, it } from "vitest";
import { installCityLook } from "./cityLook";

describe("the look of the city", () => {
  it("fits the shaders of the installed three.js, once", () => {
    installCityLook();
    const { tonemapping_pars_fragment: tone, fog_fragment: fog } = ShaderChunk;
    expect(tone).toContain("return CityLook( color )");
    expect(tone.match(/vec3 CityLook\(/g)).toHaveLength(1);
    // The original curve stays for whoever asks for it.
    expect(tone).toContain("vec3 AgXToneMapping(");
    expect(fog).toContain("1.35");
    installCityLook();
    expect(ShaderChunk.tonemapping_pars_fragment).toBe(tone);
  });
});

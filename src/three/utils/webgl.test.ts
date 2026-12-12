import { describe, expect, it } from "vitest";
import { detectWebGL2, formatRendererName } from "./webgl";

describe("detectWebGL2", () => {
  it("reports no-dom outside a browser instead of throwing", () => {
    expect(detectWebGL2()).toEqual({ supported: false, reason: "no-dom" });
  });
});

describe("formatRendererName", () => {
  it("extracts the GPU from ANGLE strings", () => {
    expect(
      formatRendererName("ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001900) Direct3D11 vs_5_0 ps_5_0, D3D11)"),
    ).toBe("AMD Radeon(TM) Graphics");
  });

  it("falls back for unknown or missing names", () => {
    expect(formatRendererName(null)).toBe("Unknown GPU");
    expect(formatRendererName("Apple GPU")).toBe("Apple GPU");
  });
});

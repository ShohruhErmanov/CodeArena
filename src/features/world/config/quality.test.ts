import { describe, expect, it } from "vitest";
import { QUALITY_PROFILES, resolveAutoTier, resolveQualityProfile } from "./quality";

describe("resolveAutoTier", () => {
  it("starts phones and touch devices at low", () => {
    expect(resolveAutoTier({ coarsePointer: true, hardwareConcurrency: 8, deviceMemory: 8 })).toBe("low");
    expect(resolveAutoTier({ viewportWidth: 390, hardwareConcurrency: 8 })).toBe("low");
  });

  it("uses medium for constrained desktops and high for capable ones", () => {
    expect(resolveAutoTier({ hardwareConcurrency: 4, viewportWidth: 1440 })).toBe("medium");
    expect(resolveAutoTier({ hardwareConcurrency: 16, deviceMemory: 2, viewportWidth: 1440 })).toBe("medium");
    expect(resolveAutoTier({ hardwareConcurrency: 16, deviceMemory: 8, viewportWidth: 1440 })).toBe("high");
  });

  it("defaults sensibly when hints are missing", () => {
    expect(resolveAutoTier({})).toBe("medium");
  });
});

describe("quality profiles", () => {
  it("lets an explicit setting override device hints", () => {
    expect(resolveQualityProfile("high", { coarsePointer: true }).tier).toBe("high");
    expect(resolveQualityProfile("auto", { coarsePointer: true }).tier).toBe("low");
  });

  it("only enables shadows with a real shadow map, and never exceeds DPR 2", () => {
    for (const profile of Object.values(QUALITY_PROFILES)) {
      expect(profile.shadows).toBe(profile.shadowMapSize > 0);
      expect(profile.maxDpr).toBeGreaterThanOrEqual(1);
      expect(profile.maxDpr).toBeLessThanOrEqual(2);
    }
  });
});

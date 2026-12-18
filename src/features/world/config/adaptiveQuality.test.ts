import { describe, expect, it } from "vitest";
import { AUTO_START, autoStep, FrameSampler, judgeFrames, type AutoQuality } from "./adaptiveQuality";
import type { QualityTier } from "./quality";

const fps = (n: number) => 1 / n;

/** Feeds one frame rate per measured stretch; `rate` may depend on the step that is being drawn. */
function play(suggested: QualityTier, rate: (tier: QualityTier, scale: number) => number, stretches = 12): AutoQuality {
  let auto = AUTO_START;
  for (let i = 0; i < stretches; i += 1) {
    const { tier, scale } = autoStep(suggested, auto.drop);
    auto = judgeFrames(auto, suggested, fps(rate(tier, scale)));
  }
  return auto;
}

describe("automatic quality", () => {
  it("changes nothing while frames are fast enough", () => {
    expect(judgeFrames(AUTO_START, "high", fps(60))).toBe(AUTO_START);
    expect(judgeFrames(AUTO_START, "high", fps(46))).toBe(AUTO_START);
  });

  it("goes down until the city is smooth, then stays", () => {
    const auto = play("high", (tier, scale) => (tier === "high" ? 25 : scale === 1 && tier === "medium" ? 35 : 55));
    expect(autoStep("high", auto.drop)).toEqual({ tier: "medium", scale: 0.75 });
    expect(auto).toMatchObject({ before: null, settled: false });
  });

  it("takes a step back when it does not help, and stops: a 30 Hz limit keeps the best picture", () => {
    expect(play("high", () => 30)).toEqual({ drop: 0, before: null, settled: true });
    expect(play("medium", () => 30)).toEqual({ drop: 0, before: null, settled: true });
  });

  it("stops at the cheapest step", () => {
    const auto = play("low", (_, scale) => (scale === 1 ? 10 : 15));
    expect(autoStep("low", auto.drop)).toEqual({ tier: "low", scale: 0.75 });
    expect(auto.settled).toBe(true);
  });

  it("starts from what the device hints suggest", () => {
    for (const tier of ["low", "medium", "high"] as const) expect(autoStep(tier, 0)).toEqual({ tier, scale: 1 });
  });
});

describe("FrameSampler", () => {
  const feed = (sampler: FrameSampler, delta: number, frames: number) => {
    const out: number[] = [];
    for (let i = 0; i < frames; i += 1) {
      const result = sampler.add(delta);
      if (result !== null) out.push(result);
    }
    return out;
  };

  it("waits while the city is loading, then reports once per stretch", () => {
    const sampler = new FrameSampler(1);
    expect(feed(sampler, 0.1, 11)).toEqual([]);
    expect(feed(sampler, 0.02, 240)).toHaveLength(2);
    sampler.restart();
    expect(feed(sampler, 0.02, 120)).toEqual([]);
  });

  it("ignores hidden tabs and single hitches", () => {
    const sampler = new FrameSampler(0);
    expect(feed(sampler, 5, 1000)).toEqual([]);
    feed(sampler, 0.2, 20);
    expect(feed(sampler, 0.016, 100)[0]).toBeCloseTo(0.016);
  });
});

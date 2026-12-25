import { describe, expect, it } from "vitest";
import { FrameLog } from "./frameLog";

describe("frame log", () => {
  it("tells the rate and the longest frame of the last seconds only", () => {
    const log = new FrameLog(10);
    expect(log.over(1)).toEqual({ fps: 0, mean: 0, worst: 0 });
    log.add(400);
    for (let i = 0; i < 100; i += 1) log.add(20);
    expect(log.over(1)).toEqual({ fps: 50, mean: 20, worst: 20 });
    expect(log.over(10).worst).toBe(400);
  });

  it("keeps working when it is full", () => {
    const log = new FrameLog(10);
    for (let i = 0; i < 9000; i += 1) log.add(i < 8000 ? 5 : 10);
    expect(log.over(10).fps).toBeCloseTo(100, 0);
  });
});

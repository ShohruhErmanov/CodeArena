import { describe, expect, it, vi } from "vitest";
import { atOnce, inSteps } from "./inSteps";

function* counting(to: number, seen: number[] = []): Generator<void, number, void> {
  for (let i = 1; i <= to; i += 1) {
    seen.push(i);
    yield;
  }
  return seen.length;
}

describe("work in steps", () => {
  it("gives the same result at once and in slices", async () => {
    expect(atOnce(counting(500))).toBe(500);
    await expect(inSteps(counting(500))).resolves.toBe(500);
  });

  it("lets the page have its turn when a slice is used up", async () => {
    let clock = 0;
    vi.spyOn(performance, "now").mockImplementation(() => (clock += 4));
    const seen: number[] = [];
    const work = inSteps(counting(20, seen));
    expect(seen.length).toBeLessThan(20);
    await expect(work).resolves.toBe(20);
    vi.restoreAllMocks();
  });

  it("tells about a failure, also one in a later slice", async () => {
    function* broken(): Generator<void, number, void> {
      yield;
      throw new Error("broken piece");
    }
    await expect(inSteps(broken())).rejects.toThrow("broken piece");
  });
});

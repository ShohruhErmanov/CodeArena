import { describe, expect, it } from "vitest";
import { LESSON_PLOTS } from "@/features/frontend-city/config/layout";
import { SAFE_HEIGHT, safeHeightAt } from "./safeHeight";

describe("bird safe height", () => {
  it("keeps birds clear of the FRONTEND lesson buildings too", () => {
    for (const plot of LESSON_PLOTS) {
      // Sampled on a 3 m grid and blended, so allow a metre below the full clearance.
      expect(safeHeightAt(plot.x, plot.z), `lesson ${plot.lesson}`).toBeGreaterThanOrEqual(plot.height + SAFE_HEIGHT.clearance - 1);
    }
  });
});

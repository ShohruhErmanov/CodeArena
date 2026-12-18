import { describe, expect, it } from "vitest";
import { recordCameraCanvas, type CharacterRuntime } from "./runtime";

describe("recordCameraCanvas", () => {
  it("reports only a replaced canvas, so the first view still eases in", () => {
    const runtime = { cameraCanvas: null } as CharacterRuntime;
    const [first, second] = [{} as HTMLCanvasElement, {} as HTMLCanvasElement];
    expect(recordCameraCanvas(runtime, first)).toBe(false);
    expect(recordCameraCanvas(runtime, first)).toBe(false); // back from the tour
    expect(recordCameraCanvas(runtime, second)).toBe(true);
    expect(recordCameraCanvas(runtime, second)).toBe(false);
  });
});

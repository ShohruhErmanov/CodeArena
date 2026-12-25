// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import PerformancePanel from "./PerformancePanel";
import { usePerformance, type PerformanceSample } from "./performanceStore";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const sample: PerformanceSample = {
  fps: 59.6, averageFps: 58.2, frameTime: 16.8, worstFrame: 31, drawCalls: 233, triangles: 1234567, programs: 104, geometries: 300, textures: 200, meshes: 180,
  parkedCars: 11, trafficCars: 40, trafficCost: 0.42, trafficLights: 60, people: 44, clip: "Idle",
};

describe("performance panel", () => {
  let host: HTMLDivElement;
  let root: Root;
  const press = (code: string) => act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { code, cancelable: true })));
  beforeEach(async () => {
    usePerformance.setState({ on: false, sample: null });
    host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
    await act(async () => root.render(<PerformancePanel />));
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
  });

  it("is closed until F9 and closes again, forgetting what it measured", async () => {
    expect(host.childElementCount).toBe(0);
    await press("F9");
    await act(async () => usePerformance.getState().publish(sample));
    expect(host.textContent).toContain("60 / 58");
    expect(host.textContent).toContain("1,234,567");
    expect(host.textContent).toContain("40 (0.42 ms)");
    await press("F9");
    expect(host.childElementCount).toBe(0);
    expect(usePerformance.getState().sample).toBeNull();
  });

  it("takes its key listener along when it goes", async () => {
    await act(async () => root.render(null));
    await press("F9");
    expect(usePerformance.getState().on).toBe(false);
  });
});

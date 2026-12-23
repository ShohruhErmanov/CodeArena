// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCityLight } from "@/three/lighting/lightingConfig";
import { useTashkentLight } from "./useTashkentLight";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-23T17:00:00+05:00") });
  useCityLight.setState({ period: 0 });
});
afterEach(() => vi.useRealTimers());

it("follows the clock while mounted, renders nothing again, and leaves no timer or listener behind", () => {
  let renders = 0;
  function World() {
    useTashkentLight();
    renders++;
    return null;
  }
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<World />));
  expect(useCityLight.getState().mode).toBe("day");
  act(() => void vi.advanceTimersByTime(3_600_000));
  expect(useCityLight.getState()).toMatchObject({ mode: "night", fade: { from: "day" } });
  act(() => void vi.advanceTimersByTime(12 * 3_600_000 + 60_000));
  expect(useCityLight.getState()).toMatchObject({ mode: "day", fade: null });

  // A hidden tab whose timers slept: the light is right as soon as it is looked at.
  vi.setSystemTime(Date.parse("2026-12-24T23:00:00+05:00"));
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(useCityLight.getState()).toMatchObject({ mode: "night", fade: null });
  expect(renders).toBe(1);

  act(() => root.unmount());
  expect(vi.getTimerCount()).toBe(0);
  vi.setSystemTime(Date.parse("2026-12-25T12:00:00+05:00"));
  document.dispatchEvent(new Event("visibilitychange"));
  expect(useCityLight.getState().mode).toBe("night");
});

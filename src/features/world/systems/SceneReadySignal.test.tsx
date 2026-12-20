// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useWorldStore } from "../store/worldStore";
import { SceneReadySignal } from "./SceneReadySignal";

const invalidate = vi.hoisted(() => vi.fn());
vi.mock("@react-three/fiber", () => ({ useThree: (select: (s: unknown) => unknown) => select({ invalidate }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const initial = useWorldStore.getState();
afterEach(() => useWorldStore.setState(initial, true));

describe("SceneReadySignal", () => {
  it("says ready again, and asks for a frame, after a lost graphics context comes back", () => {
    const root = createRoot(document.createElement("div"));
    const ready = () => useWorldStore.getState().sceneReady;
    act(() => root.render(<SceneReadySignal />));
    expect(ready()).toBe(true);
    act(() => useWorldStore.getState().setRenderer("context-lost"));
    expect(ready()).toBe(false);
    invalidate.mockClear();
    act(() => useWorldStore.getState().setRenderer("ready"));
    expect(ready()).toBe(true);
    expect(invalidate).toHaveBeenCalled();
    act(() => root.unmount());
    expect(ready()).toBe(false);
  });
});

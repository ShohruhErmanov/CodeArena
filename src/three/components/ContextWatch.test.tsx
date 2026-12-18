// @vitest-environment jsdom
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ContextWatch } from "./ContextWatch";

const canvas = vi.hoisted(() => ({ current: null as HTMLCanvasElement | null }));
vi.mock("@react-three/fiber", () => ({ useThree: (select: (s: unknown) => unknown) => select({ gl: { domElement: canvas.current } }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("reports each loss once, also under StrictMode, and asks the browser to restore the context", () => {
  canvas.current = document.createElement("canvas");
  const [onLost, onRestored] = [vi.fn(), vi.fn()];
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<StrictMode><ContextWatch onLost={onLost} onRestored={onRestored} /></StrictMode>));
  const event = new Event("webglcontextlost", { cancelable: true });
  canvas.current.dispatchEvent(event);
  canvas.current.dispatchEvent(new Event("webglcontextrestored"));
  expect(event.defaultPrevented).toBe(true);
  expect(onLost).toHaveBeenCalledTimes(1);
  expect(onRestored).toHaveBeenCalledTimes(1);
  act(() => root.unmount());
  canvas.current.dispatchEvent(new Event("webglcontextlost"));
  expect(onLost).toHaveBeenCalledTimes(1);
});

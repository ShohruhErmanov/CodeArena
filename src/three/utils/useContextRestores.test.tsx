// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useContextRestores } from "./useContextRestores";

const canvas = vi.hoisted(() => ({ current: null as HTMLCanvasElement | null }));
vi.mock("@react-three/fiber", () => ({ useThree: (select: (s: unknown) => unknown) => select({ gl: { domElement: canvas.current } }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("counts every restored context and stops listening when it goes away", () => {
  canvas.current = document.createElement("canvas");
  const seen: number[] = [];
  const Probe = () => {
    const count = useContextRestores();
    return <i ref={() => void seen.push(count)} />;
  };
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe />));
  act(() => void canvas.current!.dispatchEvent(new Event("webglcontextrestored")));
  act(() => void canvas.current!.dispatchEvent(new Event("webglcontextrestored")));
  expect(Math.max(...seen)).toBe(2);
  const remove = vi.spyOn(canvas.current, "removeEventListener");
  act(() => root.unmount());
  expect(remove).toHaveBeenCalledWith("webglcontextrestored", expect.any(Function));
});

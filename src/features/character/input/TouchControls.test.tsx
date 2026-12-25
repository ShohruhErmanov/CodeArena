// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { consumeCamera, resetInput } from "./inputStore";
import { TouchControls } from "./TouchControls";

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  resetInput();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root.render(<TouchControls />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

function send(label: string, type: string): void {
  const button = host.querySelector(`button[aria-label="${label}"]`);
  act(() => void button!.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })));
}

it("zooms with + and − while they are pressed", () => {
  send("Bring the camera closer", "pointerdown");
  expect(consumeCamera()).toMatchObject({ zoomPresses: -1, zoomHeld: -1 });
  send("Bring the camera closer", "pointerup");
  expect(consumeCamera()).toMatchObject({ zoomPresses: 0, zoomHeld: 0 });
  send("Move the camera away", "pointerdown");
  expect(consumeCamera()).toMatchObject({ zoomPresses: 1, zoomHeld: 1 });
});

it("lets go when the controls disappear under the finger", () => {
  send("Move the camera away", "pointerdown");
  act(() => root.render(null));
  expect(consumeCamera().zoomHeld).toBe(0);
});

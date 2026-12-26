// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSessionStore } from "@/features/session/sessionStore";
import { useWorldStore } from "@/features/world/store/worldStore";
import { WorldPage } from "./WorldPage";

const loads = vi.hoisted(() => ({ world3D: 0, webgl: true }));
vi.mock("@/features/world/World3D", () => {
  loads.world3D += 1;
  return { default: () => <p>the 3D city</p> };
});
vi.mock("@/three/utils/webgl", () => ({
  detectWebGL2: () => (loads.webgl ? { supported: true, version: 2, renderer: null } : { supported: false, reason: "no-webgl2" }),
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const initial = useWorldStore.getState();
let host: HTMLElement;
let root: Root;
beforeEach(() => {
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  useWorldStore.setState(initial, true);
});
/** Both views are chunks of their own. The check stays outside act(): when it fails inside, React does not finish its work. */
const shows = (text: string) =>
  vi.waitFor(async () => {
    await act(async () => {});
    expect(host.textContent).toContain(text);
  }, 5000);
const show = () => act(async () => root.render(<MemoryRouter><WorldPage /></MemoryRouter>));

it("shows the map without loading anything 3D when the device has no WebGL 2", async () => {
  loads.webgl = false;
  await show();
  await shows("does not support WebGL 2");
  expect(loads.world3D).toBe(0);
  expect(useWorldStore.getState().rendererStatus).toBe("unsupported");
});

it("loads the 3D city where WebGL 2 works", async () => {
  loads.webgl = true;
  await show();
  await shows("the 3D city");
  expect(loads.world3D).toBe(1);
});

it("offers an account to visitors only", async () => {
  loads.webgl = false;
  const join = () => host.querySelector('a[aria-label="Create account"]');
  useSessionStore.setState({ status: "anonymous", user: null });
  await show();
  expect(join()!.getAttribute("href")).toBe("/signin?mode=register&next=%2F");
  await act(async () => useSessionStore.setState({ status: "authenticated" }));
  expect(join()).toBeNull();
  useSessionStore.setState({ status: "unknown", user: null });
});

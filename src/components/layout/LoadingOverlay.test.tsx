// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWorldStore } from "@/features/world/store/worldStore";
import { LoadingOverlay } from "./LoadingOverlay";

const files = vi.hoisted(() => ({ progress: 0, loaded: 0, total: 0, errors: [] as string[] }));
vi.mock("@react-three/drei", () => ({ useProgress: () => files }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("loading screen", () => {
  let host: HTMLDivElement;
  let root: Root;
  const start = useWorldStore.getState();
  const show = () => act(async () => root.render(<LoadingOverlay />));
  const change = (state: Partial<ReturnType<typeof useWorldStore.getState>>) => act(async () => useWorldStore.setState(state));
  const pass = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
  const bar = () => Number(host.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow"));
  const loaded = { developerTower: { status: "loaded" }, developerAvatar: { status: "loaded" } } as const;

  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(files, { progress: 0, loaded: 0, total: 0, errors: [] });
    useWorldStore.setState(start, true);
    host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
  });

  it("names the stage and never says 100 % while something is missing", async () => {
    await show();
    expect(host.textContent).toContain("Starting the 3D renderer");
    Object.assign(files, { progress: 100, loaded: 12, total: 12 });
    await change({ rendererStatus: "ready", sceneReady: true });
    expect(host.textContent).toContain("Loading the Developer City");
    await change({ assets: { developerTower: { status: "loaded" } } });
    expect(host.textContent).toContain("Loading your character");
    await change({ assets: loaded });
    expect(host.textContent).toContain("Preparing light and materials");
    expect(bar()).toBe(90);
    expect(host.firstElementChild!.getAttribute("aria-hidden")).toBe("false");
  });

  it("opens when the shaders are ready and stays open when later ones are compiled", async () => {
    await show();
    await change({ rendererStatus: "ready", sceneReady: true, assets: loaded });
    await pass(1000);
    expect(bar()).toBeLessThan(100);
    await change({ compiling: false });
    await pass(1);
    expect(bar()).toBe(100);
    await pass(500);
    expect(host.childElementCount).toBe(0);
    await change({ compiling: true });
    await pass(10_000);
    expect(host.childElementCount).toBe(0);
  });

  it("does not keep the player out when a driver is slow or a file is missing", async () => {
    await show();
    await change({ rendererStatus: "ready", sceneReady: true, assets: { ...loaded, developerTower: { status: "error", message: "gone" } } });
    await pass(7000);
    await pass(500);
    expect(host.childElementCount).toBe(0);
  });

  it("does not move the bar back when more files are discovered", async () => {
    Object.assign(files, { progress: 80, loaded: 8, total: 10 });
    await show();
    Object.assign(files, { progress: 40, loaded: 8, total: 20 });
    await change({ sceneReady: true });
    expect(bar()).toBe(72);
  });
});

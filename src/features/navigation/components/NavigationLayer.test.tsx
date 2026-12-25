// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StoreApi } from "zustand";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useLocaleStore } from "@/i18n";
import { useMapWindow } from "@/features/world/map/mapWindow";
import { useNavigationStore } from "../store";
import NavigationLayer from "./NavigationLayer";

const spot = vi.hoisted(() => ({ value: { x: 60, z: 0, yaw: Math.PI / 2 } as { x: number; z: number; yaw: number } | null }));
vi.mock("@/features/character/playerSpot", () => ({ playerSpot: () => spot.value }));

function keep<T>(store: StoreApi<T>) {
  const initial = store.getState();
  return () => store.setState(initial, true);
}
const resets = [keep(useWorldStore), keep(useCameraStore), keep(useVehicleStore), keep(useInteriorStore), keep(useLocaleStore), keep(useNavigationStore), keep(useMapWindow)];
let host: HTMLElement;
let app: Root;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  spot.value = { x: 60, z: 0, yaw: Math.PI / 2 };
  useWorldStore.setState({ viewMode: "3d", sceneReady: true, rendererStatus: "ready" });
  useCameraStore.setState({ mode: "explore" });
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
  await act(async () => app.render(<NavigationLayer />));
});
afterEach(() => {
  act(() => app.unmount());
  document.body.replaceChildren();
  resets.forEach((reset) => reset());
  localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const wait = (ms = 450) => act(async () => vi.advanceTimersByTime(ms));
const miniMap = () => host.querySelector('canvas[role="img"]');
const button = (name: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
const click = (name: string) => act(async () => button(name)!.click());
const go = () => act(async () => useNavigationStore.getState().setWaypoint({ x: 402, y: 0, z: -325, place: { kind: "location", id: "mercedes-dealership" } }));

describe("navigation layer", () => {
  it("shows the mini-map in the city, and neither inside a building nor when it is switched off", async () => {
    expect(miniMap()).not.toBeNull();
    await act(async () => useInteriorStore.setState({ insideId: "nodejs-building" }));
    expect(miniMap()).toBeNull();
    await act(async () => useInteriorStore.setState({ insideId: null }));
    expect(miniMap()).not.toBeNull();
    await act(async () => useNavigationStore.getState().setPrefs({ miniMap: false }));
    expect(miniMap()).toBeNull();
  });

  it("opens the full map from the mini-map, but not from the buttons on it", async () => {
    await click("Keep north up");
    expect(useMapWindow.getState().phase).toBe("closed");
    await click("Open the city map");
    expect(useMapWindow.getState().phase).toBe("open");
  });

  it("switches between turning with the player and north up, and remembers it", async () => {
    expect(useNavigationStore.getState().orientation).toBe("heading");
    await click("Keep north up");
    expect(useNavigationStore.getState().orientation).toBe("north");
    expect(localStorage.getItem("codearena.navigation")).toContain("north");
    expect(button("Keep north up")).toBeNull();
  });

  it("guides on foot, then by car, and ends with the clear button", async () => {
    await go();
    await wait();
    expect(useNavigationStore.getState()).toMatchObject({ status: "active", transport: "walk" });
    await act(async () => useVehicleStore.setState({ phase: "seated" }));
    await wait();
    expect(useNavigationStore.getState()).toMatchObject({ status: "active", transport: "car", waypoint: { x: 402 } });
    expect(host.textContent).toMatch(/roundabout/i);
    await click("End navigation");
    await wait();
    expect(useNavigationStore.getState()).toMatchObject({ status: "idle", route: null, waypoint: null });
    expect(host.textContent).not.toMatch(/roundabout/i);
  });

  it("stops looking when it is taken away", async () => {
    await act(async () => app.render(null));
    await go();
    await wait(3000);
    expect(useNavigationStore.getState().status).toBe("planning");
  });
});

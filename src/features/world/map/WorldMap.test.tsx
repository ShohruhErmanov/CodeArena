// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StoreApi } from "zustand";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { inputStore, resetInput } from "@/features/character/input/inputStore";
import { developerApi } from "@/features/developer/api";
import { AREA_LOCATIONS, LOCATIONS } from "@/features/locations/registry/locations";
import { useGarageStore } from "@/features/garage/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useLocaleStore } from "@/i18n";
import { useNavigationStore } from "@/features/navigation/store";
import { useCityLight } from "@/three/lighting/lightingConfig";
import { WorldMapButton } from "./WorldMapButton";

function keep<T>(store: StoreApi<T>) {
  const initial = store.getState();
  return () => store.setState(initial, true);
}
const resets = [keep(useWorldStore), keep(useCameraStore), keep(useLocaleStore), keep(useDistrictStore), keep(useVehicleStore), keep(useNavigationStore), keep(useGarageStore)];
let host: HTMLElement;
let app: Root;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no layout: give the map a size.
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(700);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
  useSessionStore.setState({ status: "anonymous", user: null });
  await act(async () => app.render(<MemoryRouter><WorldMapButton /></MemoryRouter>));
});
afterEach(() => {
  act(() => app.unmount());
  document.body.replaceChildren();
  resets.forEach((reset) => reset());
  resetInput();
  useSessionStore.setState({ status: "unknown", user: null });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const opener = () => host.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
const map = () => host.querySelector<HTMLElement>('[role="dialog"]')!;
const nameOf = (e: Element) => e.getAttribute("aria-label") ?? e.textContent!.trim();
const buttons = (name: string) => [...map().querySelectorAll("button")].filter((b) => nameOf(b) === name);
const click = (element: Element) => act(async () => element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
const press = (target: EventTarget, key: string, code = key) => act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })));
const closed = () => vi.waitFor(async () => {
  await act(async () => {});
  expect(map()).toBeNull();
});
async function open() {
  await click(opener());
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(map()).not.toBeNull();
  }, { timeout: 15_000 });
}
async function choose(select: HTMLSelectElement, value: string) {
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

describe("world map", () => {
  it("has no button of its own while the mini-map is there to be clicked", async () => {
    expect(opener()).not.toBeNull();
    await act(async () => useWorldStore.setState({ viewMode: "3d", sceneReady: true, rendererStatus: "ready" }));
    expect(opener()).toBeNull();
    await act(async () => useNavigationStore.getState().setPrefs({ miniMap: false }));
    expect(opener()).not.toBeNull();
  });

  it("opens from its button, pauses the player, and closes with Escape and the close button", async () => {
    expect(map()).toBeNull();
    await open();
    expect(inputStore.getState().enabled).toBe(false);
    await press(map(), "Escape");
    expect(inputStore.getState().enabled).toBe(true);
    await closed();
    await open();
    await click(buttons("Close")[0]!);
    await closed();
    expect(inputStore.getState().enabled).toBe(true);
    expect(useCameraStore.getState().mode).toBe("explore");
  });

  it("does not resume an input that something else had paused", async () => {
    inputStore.setState({ enabled: false });
    await open();
    await press(map(), "Escape");
    expect(inputStore.getState().enabled).toBe(false);
  });

  it("keeps its keys from the game", async () => {
    await open();
    const onKey = vi.fn();
    window.addEventListener("keydown", onKey);
    await press(map(), "w", "KeyW");
    await press(map(), " ", "Space");
    expect(onKey).not.toHaveBeenCalled();
    window.removeEventListener("keydown", onKey);
  });

  it("shows every registered location as a marker and in the list, and travels to its door", async () => {
    await open();
    for (const location of LOCATIONS) expect(buttons(location.name), location.id).toHaveLength(2);
    await click(buttons("Node.js Building")[0]!);
    const travel = buttons("Travel to Node.js Building")[0]!;
    await act(async () => useCameraStore.setState({ mode: "tour" }));
    await click(travel);
    expect(useDistrictStore.getState().travelRequest).toEqual({ districtId: "backend", locationId: "nodejs-building" });
    expect(useCameraStore.getState().mode).toBe("explore");
    await closed();
  });

  it("travels to a district's own entry point", async () => {
    await open();
    await click(buttons("Tech District")[0]!);
    await click(buttons("Travel to Tech District")[0]!);
    expect(useDistrictStore.getState().travelRequest).toEqual({ districtId: "tech", locationId: undefined });
  });

  it("shows the new areas on the map and in the list, and travels to them", async () => {
    await open();
    expect(map().querySelector('[data-plan="open-world"]')).not.toBeNull();
    expect(buttons("Central Park")).toHaveLength(2);
    await click(buttons("Central Park")[0]!);
    await click(buttons("Travel to Central Park")[0]!);
    expect(useDistrictStore.getState().travelRequest).toEqual({ areaId: "central-park" });
  });

  it("shows the car dealerships as places of their areas, and travels to their doors", async () => {
    for (const { id, areaId, name } of AREA_LOCATIONS) {
      await open();
      expect(buttons(name), name).toHaveLength(2);
      await click(buttons(name)[0]!);
      await click(buttons(`Travel to ${name}`)[0]!);
      expect(useDistrictStore.getState().travelRequest).toEqual({ areaId, locationId: id });
    }
  });

  it("marks every own car where it stands, and says which one it is", async () => {
    const cars = [["chevrolet-onix", "Chevrolet Onix", -151.6, 249.4], ["bmw-m3-e36", "BMW M3 (E36)", 397, -310.1]] as const;
    const garage = {
      xpBalance: 0,
      vehicles: cars.map(([code, name, x, z], i) => ({
        id: `car-${i}`, plate: `CA 00${i} AAA`, paint: null, status: "ACTIVE" as const, place: { x, y: 0, z, yaw: 0 }, purchasedAt: "2026-12-25T10:00:00.000Z", updatedAt: "2026-12-25T11:00:00.000Z",
        model: { code, name, brand: code.startsWith("bmw") ? "BMW" as const : "CHEVROLET" as const, category: "SEDAN" as const, priceXp: 1, priceCoins: 1 },
      })),
    };
    await act(async () => useGarageStore.setState({ garage: garage as unknown as ReturnType<typeof useGarageStore.getState>["garage"] }));
    await open();
    const marks = cars.map(([, name]) => buttons(`My vehicle: ${name}`)[0]!);
    expect(marks.every(Boolean)).toBe(true);
    expect(new Set(marks.map((m) => m.style.cssText)).size).toBe(2);
    await click(marks[0]!);
    expect(map().textContent).toContain("CA 000 AAA");
    expect(map().textContent).not.toContain("CA 001 AAA");
    await act(async () => useGarageStore.setState({ garage: null }));
    expect(buttons("My vehicle: Chevrolet Onix")).toHaveLength(0);
  });

  it("does not travel from a car or without the 3D city", async () => {
    await open();
    await click(buttons("Company Headquarters")[0]!);
    const travel = () => buttons("Travel to Company Headquarters")[0]!;
    expect(travel().disabled).toBe(false);
    await act(async () => useVehicleStore.setState({ phase: "seated" }));
    expect(travel().disabled).toBe(true);
    await act(async () => {
      useVehicleStore.setState({ phase: "onFoot" });
      useWorldStore.setState({ rendererStatus: "unsupported" });
    });
    expect(travel().disabled).toBe(true);
  });

  it("keeps every control the header had", async () => {
    await open();
    const language = [...map().querySelectorAll("select")].find((s) => s.querySelector('option[value="uz"]'))!;
    const graphics = [...map().querySelectorAll("select")].find((s) => s.querySelector('option[value="low"]'))!;
    await choose(graphics, "low");
    expect(useWorldStore.getState().qualitySetting).toBe("low");
    await act(async () => useCityLight.setState({ mode: "day", fade: null }));
    const sky = [...map().querySelectorAll("button[title]")].find((b) => b.getAttribute("title")!.startsWith("Daylight"))!;
    await click(sky);
    expect(sky.getAttribute("title")).toContain("Golden hour");
    await click(buttons("Tower")[0]!);
    expect(useCameraStore.getState().mode).toBe("tour");
    expect(useWorldStore.getState().activeLocation).toBe("tower");
    await closed();
    await open();
    await click(buttons("Switch to walking")[0]!);
    expect(useCameraStore.getState().mode).toBe("explore");
    await closed();
    await open();
    await click(buttons("2D map")[0]!);
    expect(useWorldStore.getState().viewMode).toBe("2d");
    await closed();
    await open();
    await choose([...map().querySelectorAll("select")].find((s) => s.querySelector('option[value="uz"]')) ?? language, "uz");
    expect(useLocaleStore.getState().locale).toBe("uz");
    expect(map().textContent).toContain("Shahar xaritasi");
  });

  it("shows members their pages, name, rank and XP from the server", async () => {
    vi.spyOn(developerApi, "profile").mockResolvedValue({ xp: 1640, xpBalance: 1240 } as Awaited<ReturnType<typeof developerApi.profile>>);
    useSessionStore.setState({
      status: "authenticated",
      user: { id: "u", email: "a@example.com", role: "ADMIN", createdAt: "2026-12-20T10:00:00Z", profile: { id: "p", displayName: "Ada", avatar: { outfit: "midnight", skinTone: "tone2" }, rank: { code: "INTERN", level: 1, title: "Intern" } } },
    });
    await open();
    const links = [...map().querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(expect.arrayContaining(["/", "/developer", "/skills", "/projects", "/practice/html", "/admin", "/admin/assessments", "/mentor/reviews"]));
    expect(map().textContent).toContain("AdaIntern");
    await vi.waitFor(async () => {
      await act(async () => {});
      expect(map().textContent).toContain("Available: 1,240 XP");
    });
  });

  describe("destination", () => {
    const plan = () => map().querySelector<HTMLElement>('[role="group"]')!;
    const mouse = (type: string, x: number, y: number) => act(async () => plan().dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 })));
    const waypoint = () => useNavigationStore.getState().waypoint;

    it("is set by a click on the plan, replaced by the next one, and cleared", async () => {
      await open();
      expect(waypoint()).toBeNull();
      await mouse("click", 500, 350);
      const first = waypoint()!;
      expect(first).toMatchObject({ x: expect.any(Number), z: expect.any(Number) });
      await mouse("click", 700, 350);
      expect(waypoint()!.x).toBeGreaterThan(first.x + 10);
      expect(waypoint()!.z).toBeCloseTo(first.z, 0);
      await click(buttons("End navigation")[0]!);
      expect(waypoint()).toBeNull();
      expect(useNavigationStore.getState().status).toBe("idle");
    });

    it("is not set by dragging the plan", async () => {
      await open();
      await mouse("pointerdown", 500, 350);
      await mouse("pointermove", 560, 390);
      await mouse("pointerup", 560, 390);
      await mouse("click", 560, 390);
      expect(waypoint()).toBeNull();
    });
  });
});

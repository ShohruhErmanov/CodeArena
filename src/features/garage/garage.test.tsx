// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, resetInput } from "@/features/character/input/inputStore";
import { useSessionStore } from "@/features/session/sessionStore";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import { vehiclesApi, type Garage, type OwnedVehicle, type VehicleModel } from "./api";
import GarageWindow from "./components/GarageWindow";
import { activeVehicle, useGarageStore, type WorldBridge } from "./store";

vi.mock("./components/CarPreview", () => ({ default: () => null }));

const M3: VehicleModel = { code: "bmw-m3-e36", brand: "BMW", name: "BMW M3 (E36)", category: "COUPE", priceXp: 400, priceCoins: 12000 };
const X5: VehicleModel = { code: "bmw-x5", brand: "BMW", name: "BMW X5", category: "SUV", priceXp: 900, priceCoins: 27000 };
const AMG: VehicleModel = { code: "mercedes-amg-gt", brand: "MERCEDES_BENZ", name: "Mercedes-AMG GT", category: "SPORTS", priceXp: 1900, priceCoins: 57000 };
const car = (model: VehicleModel, status: OwnedVehicle["status"] = "GARAGED"): OwnedVehicle => ({
  id: `id-${model.code}`, plate: "CA 123 ABC", purchasePrice: model.priceXp, paidWith: "XP", paint: null, purchasedAt: "2026-12-24T10:00:00Z", status, model, place: status === "ACTIVE" ? { x: 1, z: 2, yaw: 0 } : null,
});
const garage = (xpBalance: number, ...vehicles: OwnedVehicle[]): Garage => ({ xpBalance, vehicles });

const initial = useGarageStore.getState();
let host: HTMLElement;
let app: Root;
function View() {
  const view = useGarageStore((s) => s.view);
  return view && <GarageWindow view={view} />;
}
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  useLocaleStore.setState({ locale: "en" });
  useSessionStore.setState({ status: "authenticated", user: null });
  useGarageStore.setState({ catalog: [M3, X5, AMG], garage: garage(500) });
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
  await act(async () => app.render(<MemoryRouter><View /></MemoryRouter>));
});
afterEach(() => {
  act(() => app.unmount());
  document.body.replaceChildren();
  useGarageStore.getState().close();
  useGarageStore.setState(initial, true);
  useSessionStore.setState({ status: "unknown", user: null });
  resetInput();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const store = () => useGarageStore.getState();
const text = () => host.textContent!;
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!).includes(label))!;
const click = (label: string) => act(async () => button(label).click());
const shop = (model: VehicleModel) => act(async () => store().open({ kind: "shop", brand: model.brand, model: model.code }));
const bridge = (over: Partial<WorldBridge> = {}): WorldBridge => ({ findPlace: () => ({ x: 5, z: 6, yaw: 0 }), inOwnCar: () => false, ...over });

describe("buying", () => {
  it("asks first, then shows what the server answers: balance, ownership and plate", async () => {
    const purchase = vi.spyOn(vehiclesApi, "purchase").mockResolvedValue({ ...garage(100, car(M3)), purchasedId: car(M3).id });
    await shop(M3);
    expect(text()).toContain("Available: 500 XP");
    expect(text()).not.toContain(AMG.name);
    await click("Buy for 400 XP");
    expect(purchase).not.toHaveBeenCalled();
    await click("Confirm");
    expect(purchase).toHaveBeenCalledExactlyOnceWith("bmw-m3-e36", "XP");
    expect(text()).toContain("Available: 100 XP");
    expect(text()).toContain("CA 123 ABC");
  });
  it("sends one request for two clicks", async () => {
    const purchase = vi.spyOn(vehiclesApi, "purchase").mockResolvedValue({ ...garage(100, car(M3)), purchasedId: car(M3).id });
    await Promise.all([store().buy("bmw-m3-e36", "XP"), store().buy("bmw-m3-e36", "XP")]);
    expect(purchase).toHaveBeenCalledTimes(1);
  });
  it("offers no purchase without enough XP, and says how much is missing", async () => {
    await shop(X5);
    expect(button("Buy for 900 XP").disabled).toBe(true);
    expect(text()).toContain("400");
  });
  it("shows the server's refusal and what the account really has", async () => {
    vi.spyOn(vehiclesApi, "purchase").mockRejectedValue(new ApiRequestError(409, "INSUFFICIENT_XP", "Not enough XP"));
    vi.spyOn(vehiclesApi, "catalog").mockResolvedValue([M3]);
    vi.spyOn(vehiclesApi, "mine").mockResolvedValue(garage(20));
    await store().buy("bmw-m3-e36", "XP");
    expect(store().garage).toEqual(garage(20));
    expect(store().problem).not.toBeNull();
  });
  it("sends visitors to the sign-in page", async () => {
    useSessionStore.setState({ status: "anonymous", user: null });
    store().forget();
    await shop(M3);
    expect(host.querySelector('a[href^="/signin"]')).not.toBeNull();
    expect(button("Buy for")).toBeUndefined();
  });
});

describe("the garage", () => {
  it("brings a car to a place the world finds, and stores the one the server says", async () => {
    const spawn = vi.spyOn(vehiclesApi, "spawn").mockResolvedValue(garage(0, car(M3), car(X5, "ACTIVE")));
    useGarageStore.setState({ garage: garage(0, car(M3, "ACTIVE"), car(X5)), bridge: bridge() });
    await store().spawn(car(X5));
    expect(spawn).toHaveBeenCalledWith(car(X5).id, { x: 5, z: 6, yaw: 0 });
    expect(activeVehicle(store().garage)?.model.code).toBe("bmw-x5");
    expect(store()).toMatchObject({ view: null, deliveries: 1, news: { kind: "delivered" } });
  });
  it("asks nothing of the server without a world, without a place, or from the driver's seat", async () => {
    const [spawn, park] = [vi.spyOn(vehiclesApi, "spawn"), vi.spyOn(vehiclesApi, "park")];
    for (const [set, local] of [[null, "no3D"], [bridge({ findPlace: () => null }), "noPlace"], [bridge({ inOwnCar: () => true }), "getOut"]] as const) {
      store().setBridge(set);
      await store().spawn(car(M3));
      expect(store().problem).toEqual({ local });
    }
    await store().park(car(M3, "ACTIVE"));
    expect(store().problem).toEqual({ local: "getOut" });
    expect(spawn).not.toHaveBeenCalled();
    expect(park).not.toHaveBeenCalled();
  });
  it("lists every car with its status and plate", async () => {
    useGarageStore.setState({ garage: garage(0, car(M3), car(AMG, "ACTIVE")) });
    await act(async () => store().open({ kind: "garage", vehicleId: null }));
    expect(text()).toContain(M3.name);
    expect(text()).toContain(AMG.name);
    expect(text()).toContain("CA 123 ABC");
  });
  it("is forgotten on sign-out, also when an answer for the old account comes later", async () => {
    let answer!: (g: Garage & { purchasedId: string }) => void;
    vi.spyOn(vehiclesApi, "purchase").mockReturnValue(new Promise((r) => { answer = r; }));
    const buying = store().buy("bmw-m3-e36", "XP");
    store().forget();
    answer({ ...garage(100, car(M3)), purchasedId: car(M3).id });
    await buying;
    expect(store().garage).toBeNull();
  });
});

describe("the window", () => {
  it("holds the player still and lets go on Escape", async () => {
    inputStore.setState({ enabled: true });
    await act(async () => store().open({ kind: "talk", brand: "BMW", role: "receptionist", staffId: "bmw-receptionist" }));
    expect(inputStore.getState().enabled).toBe(false);
    await click("View vehicles");
    expect(text()).toContain(M3.name);
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(inputStore.getState().enabled).toBe(true);
  });
});

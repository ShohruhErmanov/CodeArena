// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, resetInput } from "@/features/character/input/inputStore";
import { useEconomyStore } from "@/features/economy/store";
import { economyApi } from "@/features/economy/api";
import { useSessionStore } from "@/features/session/sessionStore";
import { developerApi, type SessionUser } from "@/features/developer/api";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import { vehiclesApi, type Garage, type OwnedVehicle, type VehicleModel } from "./api";
import GarageWindow from "./components/GarageWindow";
import { useGarageStore, type WorldBridge } from "./store";

vi.mock("./components/CarPreview", () => ({ default: () => null }));

const M3: VehicleModel = { code: "bmw-m3-e36", brand: "BMW", name: "BMW M3 (E36)", category: "COUPE", priceXp: 400, priceCoins: 12000 };
const X5: VehicleModel = { code: "bmw-x5", brand: "BMW", name: "BMW X5", category: "SUV", priceXp: 900, priceCoins: 27000 };
const AMG: VehicleModel = { code: "mercedes-amg-gt", brand: "MERCEDES_BENZ", name: "Mercedes-AMG GT", category: "SPORTS", priceXp: 1900, priceCoins: 57000 };
const car = (model: VehicleModel, status: OwnedVehicle["status"] = "GARAGED"): OwnedVehicle => ({
  id: `id-${model.code}`, plate: "CA 123 ABC", purchasePrice: model.priceXp, paidWith: "XP", paint: null, purchasedAt: "2026-12-24T10:00:00Z", updatedAt: "2026-12-24T10:00:00Z", status, model, place: status === "ACTIVE" ? { x: 1, z: 2, yaw: 0 } : null,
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
  it("hands the new car over in the city at once, and keeps it in the garage when that fails", async () => {
    vi.spyOn(vehiclesApi, "purchase").mockResolvedValue({ ...garage(100, car(M3)), purchasedId: car(M3).id });
    const spawn = vi.spyOn(vehiclesApi, "spawn").mockResolvedValueOnce(garage(100, car(M3, "ACTIVE")));
    store().setBridge(bridge());
    await store().buy("bmw-m3-e36", "XP");
    expect(spawn).toHaveBeenCalledExactlyOnceWith(car(M3).id, { x: 5, z: 6, yaw: 0 });
    expect(store().garage?.vehicles[0]?.status).toBe("ACTIVE");
    spawn.mockRejectedValue(new ApiRequestError(500, "INTERNAL_ERROR", "down"));
    await store().buy("bmw-m3-e36", "XP");
    expect(store()).toMatchObject({ problem: null, bought: car(M3).id, garage: { vehicles: [{ status: "GARAGED" }] } });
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

describe("when something cannot be read", () => {
  const down = () => new ApiRequestError(500, "INTERNAL_ERROR", "Something went wrong on our side");
  beforeEach(() => {
    useGarageStore.setState({ catalog: null, garage: null });
    vi.spyOn(economyApi, "wallet").mockRejectedValue(down());
  });
  afterEach(() => useEconomyStore.getState().forget());

  it("says so, and trying again brings the cars without a trace of the failure", async () => {
    const catalog = vi.spyOn(vehiclesApi, "catalog").mockRejectedValue(down());
    const mine = vi.spyOn(vehiclesApi, "mine").mockRejectedValue(down());
    await shop(M3);
    expect(text()).toContain("could not be loaded");
    let answer!: (models: VehicleModel[]) => void;
    catalog.mockReturnValue(new Promise((r) => { answer = r; }));
    mine.mockResolvedValue(garage(500));
    await click("Try again");
    expect(text()).toContain("Loading");
    await act(async () => answer([M3, AMG]));
    expect(text()).toContain(M3.name);
    expect(store().problem).toBeNull();
  });
  it("offers another try when only the garage is missing, instead of silence", async () => {
    vi.spyOn(vehiclesApi, "catalog").mockResolvedValue([M3]);
    const mine = vi.spyOn(vehiclesApi, "mine").mockRejectedValue(down());
    await shop(M3);
    expect(text()).toContain(M3.name);
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    mine.mockResolvedValue(garage(500));
    await click("Try again");
    expect(button("Buy for 400 XP").disabled).toBe(false);
    // An unknown balance is not an empty one.
    expect(text()).toContain("CA Coins could not be read");
    expect(text()).not.toContain("more CA Coins");
  });
  it("knows the signed-in player again once the server is back", async () => {
    const session = vi.spyOn(developerApi, "session").mockRejectedValue(down());
    const catalog = vi.spyOn(vehiclesApi, "catalog").mockRejectedValue(down());
    vi.spyOn(vehiclesApi, "mine").mockResolvedValue(garage(500));
    await useSessionStore.getState().refresh();
    expect(useSessionStore.getState().status).toBe("offline");
    await shop(M3);
    session.mockResolvedValue({ id: "u1", email: "a@example.test", role: "STUDENT", profile: null } as unknown as SessionUser);
    catalog.mockResolvedValue([M3]);
    await click("Try again");
    expect(useSessionStore.getState().status).toBe("authenticated");
    expect(button("Buy for 400 XP").disabled).toBe(false);
  });
  it("asks nothing about a visitor, and tells an empty showroom from a failure", async () => {
    useSessionStore.setState({ status: "anonymous", user: null });
    vi.spyOn(vehiclesApi, "catalog").mockResolvedValue([]);
    const mine = vi.spyOn(vehiclesApi, "mine");
    await shop(M3);
    expect(text()).toContain("no cars for sale");
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(mine).not.toHaveBeenCalled();
    expect(economyApi.wallet).not.toHaveBeenCalled();
  });
});

describe("the garage", () => {
  it("brings a car to a place the world finds, and stores the one the server says", async () => {
    const spawn = vi.spyOn(vehiclesApi, "spawn").mockResolvedValue(garage(0, car(M3, "ACTIVE"), car(X5, "ACTIVE")));
    useGarageStore.setState({ garage: garage(0, car(M3, "ACTIVE"), car(X5)), bridge: bridge() });
    await store().spawn(car(X5));
    expect(spawn).toHaveBeenCalledWith(car(X5).id, { x: 5, z: 6, yaw: 0 });
    // The other car stays out, and only the one that was called is put somewhere new.
    expect(store().garage?.vehicles.map((v) => v.status)).toEqual(["ACTIVE", "ACTIVE"]);
    expect(store()).toMatchObject({ view: null, deliveries: { [car(X5).id]: 1 }, news: { kind: "delivered" } });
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

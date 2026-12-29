// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, resetInput } from "@/features/character/input/inputStore";
import { useGarageStore } from "@/features/garage/store";
import { useNavigationStore } from "@/features/navigation/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import { economyApi, jobsApi, type CoinTransaction, type JobOffer, type Shift, type Wallet } from "./api";
import { EconomyLayer } from "./components/EconomyLayer";
import JobTracker from "./components/JobTracker";
import { MoneyChip } from "./components/MoneyChip";
import VenuePanel from "./components/VenuePanel";
import WalletWindow from "./components/WalletWindow";
import { setEffects, speedFactor } from "./effects";
import { useJobsStore } from "./jobs";
import { useEconomyStore } from "./store";

const spot = vi.hoisted(() => ({ value: null as { x: number; z: number; yaw: number } | null }));
vi.mock("@/features/character/playerSpot", () => ({ playerSpot: () => spot.value }));

const row = (id: number, amount: number, over: Partial<CoinTransaction> = {}): CoinTransaction => ({
  id: String(id), type: amount < 0 ? "PURCHASE" : "JOB_REWARD", amount, balanceAfter: 5000 + amount, description: "x", source: amount < 0 ? "PRODUCT" : "JOB", code: amount < 0 ? "coffee" : "courier", createdAt: "2026-12-25T10:00:00Z", ...over,
});
const START = row(1, 5000, { type: "INITIAL_BALANCE", source: "REGISTRATION", code: "starting-balance", balanceAfter: 5000 });
const wallet = (balance: number, ...recent: CoinTransaction[]): Wallet => ({
  balance, openingBalance: 5000, totalEarned: Math.max(0, balance - 5000), totalSpent: Math.max(0, 5000 - balance), recent: [...recent, START], effects: [], serverTime: new Date().toISOString(),
});
const shift = (over: Partial<Shift> = {}): Shift => ({
  id: "s1", jobCode: "courier", status: "ACTIVE", step: 0, steps: 2, mistakes: 0, maxMistakes: null, reward: 300, paid: null, startedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 600_000).toISOString(),
  stops: [{ id: "a", place: { kind: "area", id: "shopping" }, x: 100, z: 200 }, { id: "b", place: { kind: "area", id: "shopping" }, x: 150, z: 200 }],
  radius: 7, by: "FOOT", task: null, readyAt: new Date(Date.now() - 1000).toISOString(), serverTime: new Date().toISOString(), ...over,
});
const offer = (over: Partial<JobOffer> = {}): JobOffer => ({ code: "shop-assistant", venue: "city-cafe", difficulty: "EASY", kind: "DESK", by: null, steps: 5, pay: { from: 196, to: 280 }, left: 12, availableAt: null, ...over });

const stores = [useEconomyStore, useJobsStore, useGarageStore, useSessionStore, useNavigationStore, useVehicleStore] as const;
const initials = stores.map((s) => s.getState());
let host: HTMLElement;
let app: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  useLocaleStore.setState({ locale: "en" });
  useSessionStore.setState({ status: "authenticated", user: null });
  vi.spyOn(economyApi, "catalog").mockResolvedValue({
    products: [{ code: "coffee", price: 60, speedPercent: 15, minutes: 4 }, { code: "lunch", price: 220, speedPercent: 20, minutes: 15 }],
    repaint: { price: 750, colors: ["factory", "red"], radius: 45 },
  });
  vi.spyOn(jobsApi, "overview").mockImplementation(async () => ({ jobs: [offer()], shift: null, today: { earned: 0, limit: 8000 }, serverTime: new Date().toISOString() }));
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  document.body.replaceChildren();
  useEconomyStore.getState().close();
  useEconomyStore.getState().forget();
  useJobsStore.getState().forget();
  stores.forEach((s, i) => (s.setState as (state: unknown, replace: true) => void)(initials[i], true));
  spot.value = null;
  resetInput();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const show = (node: ReactNode) => act(async () => app.render(<MemoryRouter>{node}</MemoryRouter>));
const text = () => host.textContent!.replace(/\u00a0/g, " ");
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!).includes(label))!;
const click = (label: string) => act(async () => button(label).click());
const store = () => useEconomyStore.getState();

describe("money in the navigation", () => {
  it("shows the server's balance, formatted, and nothing to visitors", async () => {
    await show(<MoneyChip />);
    expect(host.querySelector("button")).toBeNull();
    for (const [balance, shown] of [[5000, "5,000"], [25000, "25,000"], [1000000, "1,000,000"]] as const) {
      await act(async () => useEconomyStore.setState({ wallet: wallet(balance) }));
      expect(button("Wallet").getAttribute("aria-label")).toBe(`Wallet: ${shown} CA Coins`);
    }
  });
  it("tells what came in, once, and welcomes a new wallet only", async () => {
    const read = vi.spyOn(economyApi, "wallet").mockResolvedValue(wallet(5000));
    useSessionStore.setState({ status: "authenticated", user: { id: "u1" } as never });
    await show(<EconomyLayer onWorld />);
    expect(text()).toBe("");
    read.mockResolvedValue(wallet(5300, row(2, 300)));
    await act(async () => store().refresh());
    expect(text()).toContain("+300 CA Coins · Courier");
    const { serial } = store().news!;
    await act(async () => store().refresh());
    expect(store().news!.serial).toBe(serial);
    await act(async () => useSessionStore.setState({ status: "anonymous", user: null }));
    expect(store()).toMatchObject({ wallet: null, news: null });
  });
  it("drops an answer that is older than what is known", async () => {
    let late!: (w: Wallet) => void;
    vi.spyOn(economyApi, "wallet").mockReturnValueOnce(new Promise((r) => { late = r; })).mockResolvedValue(wallet(5300, row(2, 300)));
    const first = store().refresh();
    await store().refresh();
    late(wallet(5000));
    await first;
    expect(store().wallet!.balance).toBe(5300);
  });
});

describe("shop", () => {
  it("charges one request for two clicks, and repeats the same one when no answer came", async () => {
    useEconomyStore.setState({ wallet: wallet(5000) });
    const purchase = vi.spyOn(economyApi, "purchase").mockRejectedValueOnce(new ApiRequestError(0, "NETWORK_ERROR", "offline")).mockResolvedValue(wallet(4940, row(2, -60)));
    await Promise.all([store().buy("coffee"), store().buy("coffee")]);
    expect(purchase).toHaveBeenCalledTimes(1);
    expect(store()).toMatchObject({ problem: "offline", wallet: { balance: 5000 } });
    expect(await store().buy("coffee")).toBe(true);
    expect(purchase.mock.calls[1]).toEqual(purchase.mock.calls[0]);
    await store().buy("coffee");
    expect(purchase.mock.calls[2]![1]).not.toBe(purchase.mock.calls[1]![1]);
  });
  it("sells at the café, and says what is missing instead of selling", async () => {
    vi.spyOn(economyApi, "purchase").mockResolvedValue(wallet(40, row(2, -60)));
    useEconomyStore.setState({ wallet: { ...wallet(100) } });
    await show(<VenuePanel venue="city-cafe" />);
    expect(button("Buy Lunch").disabled).toBe(true);
    expect(text()).toContain("You need 120 more CA Coins.");
    await click("Buy Coffee");
    expect(text()).toContain("Bought: Coffee.");
    expect(button("Buy Coffee").disabled).toBe(true);
  });
  it("makes faster while it works: shoes add to the best drink", () => {
    const at = Date.now();
    setEffects([{ productCode: "coffee", speedPercent: 15, activeUntil: new Date(at + 1000).toISOString() }, { productCode: "energy-drink", speedPercent: 30, activeUntil: new Date(at + 500).toISOString() }, { productCode: "running-shoes", speedPercent: 15, activeUntil: null }], 0);
    expect(speedFactor(at)).toBeCloseTo(1.45);
    expect(speedFactor(at + 700)).toBeCloseTo(1.3);
    expect(speedFactor(at + 2000)).toBeCloseTo(1.15);
    setEffects([], 0);
    expect(speedFactor()).toBe(1);
  });
});

describe("desk work", () => {
  const task = { kind: "CHANGE" as const, items: [{ code: "bread" as const, price: 12, quantity: 2 }], paid: 50 };
  const desk = (over: Partial<Shift> = {}) => shift({ jobCode: "shop-assistant", stops: null, by: null, radius: null, steps: 1, maxMistakes: 2, task, ...over });
  const type = (value: string) => act(async () => {
    const input = host.querySelector("input")!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  it("is started, answered and paid", async () => {
    vi.spyOn(jobsApi, "start").mockResolvedValue(desk());
    const answer = vi.spyOn(jobsApi, "answer").mockResolvedValueOnce(desk({ mistakes: 1, reward: 238 })).mockResolvedValue(desk({ status: "COMPLETED", step: 1, mistakes: 1, paid: 238, task: null }));
    vi.spyOn(economyApi, "wallet").mockResolvedValue(wallet(5238, row(2, 238)));
    useEconomyStore.setState({ wallet: wallet(5000) });
    await show(<VenuePanel venue="city-cafe" />);
    await click("Start shift");
    expect(text()).toContain("The customer pays with 50.");
    await type("25");
    await click("Answer");
    expect(answer).toHaveBeenLastCalledWith("s1", 0, 25);
    expect(text()).toContain("That is not right");
    await type("26");
    await click("Answer");
    expect(text()).toContain("Shift finished: Shop assistant.");
    expect(store().wallet!.balance).toBe(5238);
  });
  it("tells what the day still pays, and starts nothing beyond it", async () => {
    const day = (earned: number) => vi.spyOn(jobsApi, "overview").mockResolvedValue({ jobs: [offer()], shift: null, today: { earned, limit: 8000 }, serverTime: new Date().toISOString() });
    day(1200);
    await show(<VenuePanel venue="city-cafe" />);
    expect(text()).toContain("up to 8,000 a day. Earned today: 1,200.");
    expect(text()).not.toContain("is left for today");
    day(7900);
    await act(async () => useJobsStore.getState().load());
    expect(text()).toContain("Only 100 is left for today");
    expect(button("Start shift").disabled).toBe(false);
    day(8000);
    await act(async () => useJobsStore.getState().load());
    expect(text()).toContain("You have earned all that side jobs pay on one day.");
    expect(button("Start shift").disabled).toBe(true);
  });
  it("asks visitors to sign in", async () => {
    useSessionStore.setState({ status: "anonymous", user: null });
    await show(<VenuePanel venue="city-cafe" />);
    expect(host.querySelector('a[href^="/signin"]')).not.toBeNull();
    expect(button("Start shift")).toBeUndefined();
  });
});

describe("work on the street", () => {
  function Tracker() {
    const current = useJobsStore((s) => s.shift);
    return current && <JobTracker shift={current} />;
  }
  const look = (ms = 300) => act(async () => vi.advanceTimersByTimeAsync(ms));
  it("leads to the stop, tells the server on arrival, and leads on", async () => {
    vi.useFakeTimers();
    const reach = vi.spyOn(jobsApi, "reach").mockResolvedValue(shift({ step: 1 }));
    useJobsStore.setState({ shift: shift() });
    spot.value = { x: 60, z: 200, yaw: 0 };
    await show(<Tracker />);
    expect(useNavigationStore.getState().waypoint).toMatchObject({ x: 100, z: 200, place: { kind: "area", id: "shopping" } });
    await look();
    expect(text()).toContain("40 m");
    expect(reach).not.toHaveBeenCalled();
    spot.value = { x: 98, z: 200, yaw: 0 };
    await look();
    expect(reach).toHaveBeenCalledExactlyOnceWith("s1", 0, { x: 98, z: 200 });
    expect(useNavigationStore.getState().waypoint).toMatchObject({ x: 150, z: 200 });
  });
  it("waits for a stopped car where a passenger waits, and does not insist after a refusal", async () => {
    vi.useFakeTimers();
    const reach = vi.spyOn(jobsApi, "reach").mockRejectedValue(new ApiRequestError(409, "JOB_TOO_FAST", "Wait"));
    useJobsStore.setState({ shift: shift({ jobCode: "taxi-driver", by: "CAR", radius: 24 }) });
    spot.value = { x: 100, z: 210, yaw: 0 };
    await show(<Tracker />);
    await look();
    expect(text()).toContain("Come by car");
    useVehicleStore.setState({ phase: "seated", speedKmh: 40 });
    await look();
    expect(text()).toContain("Stop the car");
    expect(reach).not.toHaveBeenCalled();
    useVehicleStore.setState({ speedKmh: 0 });
    await look(2000);
    expect(reach).toHaveBeenCalledTimes(1);
    await look(3000);
    expect(reach).toHaveBeenCalledTimes(2);
  });
  it("shows the pay at the end and takes the way off the map", async () => {
    vi.spyOn(jobsApi, "reach").mockResolvedValue(shift({ step: 2, status: "COMPLETED", paid: 300 }));
    useJobsStore.setState({ shift: shift({ step: 1 }) });
    await show(<Tracker />);
    expect(useNavigationStore.getState().waypoint).not.toBeNull();
    await act(async () => void (await useJobsStore.getState().reach({ x: 150, z: 200 })));
    expect(text()).toContain("Shift finished: Courier. 300");
    expect(useNavigationStore.getState().waypoint).toBeNull();
  });
});

describe("the wallet window", () => {
  function Window() {
    const view = useEconomyStore((s) => s.view);
    return view && <WalletWindow tab={view} />;
  }
  it("shows balance, totals, income and purchases, and lets the player go on Escape", async () => {
    inputStore.setState({ enabled: true });
    vi.spyOn(economyApi, "wallet").mockResolvedValue(wallet(4940, row(2, -60)));
    const history = vi.spyOn(economyApi, "transactions").mockImplementation(async (direction) => {
      const items = direction === "IN" ? [START] : [row(2, -60)];
      return { items, meta: { page: 1, pageSize: 20, total: items.length } };
    });
    await show(<Window />);
    await act(async () => store().open());
    expect(inputStore.getState().enabled).toBe(false);
    expect(text()).toContain("4,940");
    expect(text()).toContain("−60");
    await click("Income");
    expect(history).toHaveBeenLastCalledWith("IN", 1);
    expect(text()).toContain("Welcome to the city");
    await click("Purchases");
    expect(text()).toContain("Coffee");
    expect(text()).not.toContain("Welcome to the city");
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(host.querySelector('[role="dialog"]')).toBeNull();
    expect(inputStore.getState().enabled).toBe(true);
  });
  it("leads to the places of the economy", async () => {
    vi.spyOn(economyApi, "wallet").mockResolvedValue(wallet(5000));
    await show(<Window />);
    await act(async () => store().open("places"));
    expect(text()).toContain("Courier Depot");
    expect(text()).toContain("BMW Showroom");
    await click("Take me there");
    expect(useNavigationStore.getState().waypoint).toMatchObject({ x: 110.5, z: 240.6, place: { kind: "location", id: "city-cafe" } });
    expect(store().view).toBeNull();
  });
});

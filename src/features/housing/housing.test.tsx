// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCareerStore } from "@/features/career/store";
import { useEconomyStore } from "@/features/economy/store";
import { transactionText } from "@/features/economy/words";
import { NO_HOMES, useOwnedHomes } from "@/features/interiors/ownedHomes";
import { useSessionStore } from "@/features/session/sessionStore";
import { translate } from "@/i18n";
import { api, ApiRequestError } from "@/lib/api/client";
import HomePage from "@/pages/HomePage";
import type { Housing } from "./api";
import HomePanel from "./components/HomePanel";
import { useHousingStore } from "./store";

const housing = (over: { bought?: boolean; rug?: boolean } = {}): Housing => ({
  homes: [
    { code: "starter-home", price: 0, upkeep: 0, equipment: ["bed"], owned: true, current: !over.bought, acquiredAt: "2026-12-29T10:00:00Z" },
    { code: "improved-apartment", price: 60_000, upkeep: 600, equipment: ["bed", "kitchen"], owned: over.bought ?? false, current: over.bought ?? false, acquiredAt: null },
    { code: "luxury-home", price: 450_000, upkeep: 4000, equipment: ["piano"], owned: false, current: false, acquiredAt: null },
  ],
  furniture: [
    { code: "round-rug", slot: "rug", price: 800, owned: over.rug ?? false, inUse: over.rug ?? false },
    { code: "telescope", slot: "display", price: 8000, owned: true, inUse: false },
  ],
  upkeep: { home: over.bought ? "improved-apartment" : null, amount: over.bought ? 600 : 0, maxPercent: 50 },
});

let host: HTMLDivElement;
let root: Root;
const refresh = vi.fn(async () => undefined);
const load = vi.fn(async () => undefined);
const show = async (element: React.ReactNode) => {
  await act(async () => root.render(<RouterProvider router={createMemoryRouter([{ path: "*", element }])} />));
};
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === label);
const click = async (label: string) => act(async () => button(label)!.click());

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  useSessionStore.setState({ status: "authenticated" });
  useEconomyStore.setState({ wallet: { balance: 70_000, openingBalance: 0, totalEarned: 0, totalSpent: 0, recent: [], effects: [], serverTime: "" }, refresh });
  useCareerStore.setState({ load });
  vi.spyOn(api, "get").mockImplementation((async () => housing()) as never);
  await useHousingStore.getState().load();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  useHousingStore.getState().forget();
  vi.restoreAllMocks();
  refresh.mockClear();
  load.mockClear();
});

it("lists homes with price and upkeep, and says what is missing instead of offering what is too dear", async () => {
  await show(<HomePage />);
  const [starter, improved, luxury] = [...host.querySelectorAll("main ul")][0]!.children;
  expect(starter!.textContent).toContain("You live here");
  expect(improved!.textContent).toMatch(/60,000.*600/);
  expect(luxury!.textContent).toContain("380,000 more coins needed");
  expect(button("Buy: Luxury home")).toBeUndefined();
  expect(host.textContent).toContain("The starter flat has no upkeep");
});

it("buys a home only after a second yes, and tells the city, the wallet and the profile", async () => {
  const post = vi.spyOn(api, "post").mockResolvedValue(housing({ bought: true }) as never);
  await show(<HomePage />);
  await click("Buy: Improved apartment");
  expect(host.textContent).toContain("Pay 60,000 CA Coins?");
  await click("Cancel");
  expect(post).not.toHaveBeenCalled();
  await click("Buy: Improved apartment");
  await click("Yes, buy it");
  expect(post.mock.calls).toEqual([["/housing/homes", { code: "improved-apartment" }]]);
  expect(useOwnedHomes.getState()).toMatchObject({ owned: ["starter-home", "improved-apartment"], current: "improved-apartment" });
  expect([refresh.mock.calls.length, load.mock.calls.length]).toEqual([1, 1]);
  expect(host.textContent).toContain("“Improved apartment”: 600 CA Coins");
  expect(button("Move in")).toBeDefined();
});

it("buys furniture and puts it in, and takes something out again", async () => {
  vi.spyOn(api, "post").mockResolvedValue(housing({ rug: true }) as never);
  const put = vi.spyOn(api, "put").mockResolvedValue(housing() as never);
  await show(<HomePage />);
  expect(button("Put it in: Telescope")).toBeDefined();
  await click("Buy: Round rug");
  await click("Yes, buy it");
  expect(useOwnedHomes.getState().items).toEqual([{ code: "round-rug", slot: "rug" }]);
  await click("Put it away: Round rug");
  expect(put.mock.calls[0]!.slice(0, 2)).toEqual(["/housing/furniture/round-rug", { inUse: false }]);
  expect(useOwnedHomes.getState().items).toEqual([]);
});

it("keeps the reason on the screen when a purchase is refused, beside what is true now", async () => {
  vi.spyOn(api, "post").mockRejectedValue(new ApiRequestError(409, "PRODUCT_ALREADY_OWNED", "You already have this"));
  vi.mocked(api.get).mockImplementation((async () => housing({ bought: true })) as never);
  await show(<HomePage />);
  await click("Buy: Improved apartment");
  await click("Yes, buy it");
  expect(host.querySelector("[role=alert]")!.textContent).toBe("You already have this");
  expect(useOwnedHomes.getState().current).toBe("improved-apartment");
});

it("offers the home at its door, and asks a guest to sign in", async () => {
  await show(<HomePanel id="improved-apartment" />);
  expect(button("Buy: Improved apartment")).toBeDefined();
  act(() => useSessionStore.setState({ status: "anonymous" }));
  expect(host.textContent).toContain("Sign in to buy this home");
  expect(host.querySelector("a")!.getAttribute("href")).toBe("/signin?next=%2F");
});

it("forgets the homes with the account, and names purchases in the wallet", () => {
  useHousingStore.getState().forget();
  expect(useOwnedHomes.getState()).toEqual(NO_HOMES);
  const t = translate as never;
  const bought = { id: "1", type: "PURCHASE" as const, amount: -1, balanceAfter: 0, description: "Server text", createdAt: "" };
  expect(transactionText(t, { ...bought, source: "HOME", code: "luxury-home" })).toBe("Luxury home");
  expect(transactionText(t, { ...bought, source: "FURNITURE", code: "monstera" })).toBe("Monstera");
});

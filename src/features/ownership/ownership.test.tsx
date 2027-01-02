// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { api, ApiRequestError } from "@/lib/api/client";
import PropertyPage from "@/pages/PropertyPage";
import type { OwnedThing, Purchase } from "./api";

const thing = (over: Partial<OwnedThing>): OwnedThing => ({ id: over.code ?? "x", kind: "HOME", code: "starter-home", name: "Starter flat", price: 0, currency: "COINS", source: "PURCHASED", acquiredAt: "2026-12-29T10:00:00Z", active: null, plate: null, ...over });
const HOME = thing({ source: "GRANTED", active: true });
const ALL = [
  HOME,
  thing({ kind: "VEHICLE", code: "bmw-m3-e36", name: "BMW M3 (E36)", price: 400, currency: "XP", active: false, plate: "01 A 123 BC" }),
  thing({ kind: "FURNITURE", code: "monstera", name: "Monstera", price: 700, active: true }),
  thing({ kind: "PRODUCT", code: "running-shoes", name: "Running shoes", price: 4500 }),
  thing({ kind: "PROFILE_COSMETIC", code: "later", name: "Something of a later version", price: 10 }),
];
const payment = (n: number, over: Partial<Purchase> = {}): Purchase => ({ id: `coins-${n}`, source: "PRODUCT", code: "coffee", description: "Coffee", amount: 60, currency: "COINS", at: "2026-12-29T10:00:00Z", ...over });
const pageOf = (items: Purchase[], page = 1, total = items.length) => ({ items, meta: { page, pageSize: 20, total } });

let host: HTMLDivElement;
let root: Root;
const show = () => act(async () => root.render(<RouterProvider router={createMemoryRouter([{ path: "*", element: <PropertyPage /> }])} />));
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent === label);
const click = (label: string) => act(async () => button(label)!.click());
const section = (title: string) => [...host.querySelectorAll("section")].find((s) => s.querySelector("h2")!.textContent === title);

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

it("shows everything owned in its group, with what was paid in its own currency", async () => {
  vi.spyOn(api, "get").mockResolvedValue(ALL as never);
  vi.spyOn(api, "page").mockResolvedValue(pageOf([]) as never);
  await show();
  expect(section("Homes")!.textContent).toMatch(/Starter flat.*You live here.*Given to you/);
  expect(section("Cars")!.textContent).toMatch(/BMW M3 \(E36\).*In the garage.*01 A 123 BC.*400 XP/);
  expect(section("Furniture and equipment")!.textContent).toMatch(/Monstera.*In your home.*700/);
  // A kind that nothing sells yet still has its place and a name.
  expect(section("Other things")!.textContent).toMatch(/Running shoes.*4,500.*Something of a later version/);
  expect(section("Payments")!.textContent).toContain("You have not bought anything yet.");
});

it("says where things come from while there are none", async () => {
  vi.spyOn(api, "get").mockResolvedValue([HOME] as never);
  vi.spyOn(api, "page").mockResolvedValue(pageOf([]) as never);
  await show();
  expect(section("Cars")!.textContent).toContain("No car yet");
  expect(section("Furniture and equipment")!.textContent).toContain("Nothing bought yet");
  expect(section("Other things")).toBeUndefined();
});

it("reads the payments page by page and shows none twice", async () => {
  vi.spyOn(api, "get").mockResolvedValue([HOME] as never);
  const first = Array.from({ length: 20 }, (_, i) => payment(100 - i));
  // Meanwhile something was bought elsewhere: the last one of page 1 is now the first of page 2.
  const page = vi.spyOn(api, "page").mockImplementation((async (path: string) => (path.endsWith("page=2") ? pageOf([payment(81), payment(80, { id: "xp-1", source: "VEHICLE", code: "bmw-m3-e36", description: "BMW M3 (E36)", amount: 400, currency: "XP" })], 2, 22) : pageOf(first, 1, 21))) as never);
  await show();
  expect(section("Payments")!.querySelectorAll("li")).toHaveLength(20);
  await click("Show more");
  expect(page.mock.calls.at(-1)![0]).toBe("/ownership/purchases?page=2");
  expect(section("Payments")!.querySelectorAll("li")).toHaveLength(21);
  expect(section("Payments")!.querySelector("li:last-child")!.textContent).toMatch(/BMW M3 \(E36\).*400 XP/);
  expect(button("Show more")).toBeUndefined();
});

it("gives the reason when the server does not answer, and tries again", async () => {
  const get = vi.spyOn(api, "get").mockRejectedValueOnce(new ApiRequestError(503, "UNAVAILABLE", "No property now")).mockResolvedValue([HOME] as never);
  const page = vi.spyOn(api, "page").mockRejectedValueOnce(new ApiRequestError(503, "UNAVAILABLE", "No payments now")).mockResolvedValue(pageOf([payment(1)]) as never);
  await show();
  expect([...host.querySelectorAll("[role=alert]")].map((a) => a.textContent)).toEqual(["No property nowTry again", "No payments nowTry again"]);
  await click("Try again");
  await click("Try again");
  expect([get.mock.calls.length, page.mock.calls.length]).toEqual([2, 2]);
  expect(host.querySelector("[role=alert]")).toBeNull();
  expect(section("Payments")!.textContent).toContain("Coffee");
});

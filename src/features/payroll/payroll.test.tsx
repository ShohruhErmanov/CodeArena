// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { economyApi } from "@/features/economy/api";
import { useCareerStore } from "@/features/career/store";
import { useEconomyStore } from "@/features/economy/store";
import { api, ApiRequestError } from "@/lib/api/client";
import PayPage from "@/pages/PayPage";
import type { Payroll, Payslip } from "./api";

const rules = { sprintTickets: 3, performancePercent: 10, roundsOfChanges: 1, hoursBetween: 20, upkeepMaxPercent: 50 };
const slip = (over: Partial<Payslip> = {}): Payslip => ({
  id: "p1", company: { code: "firm", name: "Firmacha" }, title: "Junior developer", sprint: 1, closedAt: "2026-12-29T10:00:00Z", amount: 13_100, payableAt: "2026-12-29T10:00:00Z", paidAt: "2026-12-29T10:00:00Z",
  items: [{ kind: "BASE", accepted: 3, amount: 10_000 }, { kind: "TICKET", ticket: "a", title: "Show the date", amount: 700 }, { kind: "TICKET", ticket: "b", title: "Sort the list", amount: 700 }, { kind: "TICKET", ticket: "c", title: "Fix the total", amount: 700 }, { kind: "PERFORMANCE", percent: 10, amount: 1000 }], ...over,
});
const payroll = (payslips: Payslip[]): Payroll => ({ rules, payslips, paid: payslips.filter((p) => p.paidAt).reduce((s, p) => s + p.amount, 0), waiting: payslips.filter((p) => !p.paidAt).reduce((s, p) => s + p.amount, 0) });

let host: HTMLDivElement;
let root: Root;
let wallet: ReturnType<typeof vi.spyOn>;
const show = async (answer: Payroll | Error) => {
  vi.spyOn(api, "get").mockImplementation((async () => {
    if (answer instanceof Error) throw answer;
    return answer;
  }) as typeof api.get);
  await act(async () => root.render(<RouterProvider key={Math.random()} router={createMemoryRouter([{ path: "/career/pay", element: <PayPage /> }, { path: "*", element: null }], { initialEntries: ["/career/pay"] })} />));
};

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  useCareerStore.setState({ load: vi.fn(async () => undefined) });
  useEconomyStore.setState({ wallet: { balance: 5000, openingBalance: 5000, totalEarned: 0, totalSpent: 0, recent: [], effects: [], serverTime: "2026-12-29T10:00:00Z" } });
  wallet = vi.spyOn(economyApi, "wallet").mockRejectedValue(new Error("not in this test"));
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  useEconomyStore.getState().forget();
  vi.restoreAllMocks();
});

it("shows every line of a payslip, what is paid, and when the rest comes", async () => {
  await show(payroll([slip({ id: "p2", sprint: 2, amount: 4033, payableAt: "2026-12-30T06:00:00Z", paidAt: null, items: [{ kind: "BASE", accepted: 1, amount: 3333 }, { kind: "TICKET", ticket: "d", title: "Trim the name", amount: 700 }] }), slip()]));
  const [second, first] = [...host.querySelectorAll("article")].map((a) => a.textContent!);
  for (const said of ["Sprint 2, Firmacha", "Waiting", "Will be paid Dec 30, 2026", "Pay for 1 of 3 tickets", "3,333", "Bonus: Trim the name", "4,033"]) expect(second).toContain(said);
  expect(second).not.toContain("Clean sprint");
  for (const said of ["Paid Dec 29, 2026", "Pay for 3 of 3 tickets", "Clean sprint: 10% on top of the pay", "13,100"]) expect(first).toContain(said);
  const header = host.querySelector("header")!.textContent!;
  expect(header).toContain("Paid so far13,100");
  expect(header).toContain("Still to come4,033");
  for (const said of ["at least 20 hours", "no more than 1 round of changes, 10%", "no value in real money", "Learning simulation"]) expect(host.textContent).toContain(said);
  // Reading them may have paid one: the wallet is read again.
  expect(wallet).toHaveBeenCalled();
});

it("shows the upkeep of a home as a line that takes away, and says where its limit is", async () => {
  await show(payroll([slip({ amount: 12_500, items: [...slip().items, { kind: "UPKEEP", home: "improved-apartment", amount: -600 }] })]));
  expect(host.querySelector("article")!.textContent).toContain("Upkeep: Improved apartment−600");
  expect(host.textContent).toContain("at most 50% of it, and never from the wallet");
});

it("says how the first payslip comes about, and what is wrong when there is no answer", async () => {
  await show(payroll([]));
  expect(host.textContent).toContain("One is written when a sprint closes with at least one completed ticket.");
  expect(host.querySelector("a[href='/work']")).not.toBeNull();
  expect(host.querySelector("article")).toBeNull();
  expect(wallet).not.toHaveBeenCalled();
  await show(new ApiRequestError(500, "INTERNAL_ERROR", "Something went wrong"));
  expect(host.querySelector("[role=alert]")).not.toBeNull();
});

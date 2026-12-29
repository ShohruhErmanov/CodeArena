// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCareerStore } from "@/features/career/store";
import { messageText } from "@/features/career/words";
import { translate } from "@/i18n";
import { api, ApiRequestError } from "@/lib/api/client";
import GrowthPage from "@/pages/GrowthPage";
import type { Growth, GrowthJob, Retro as Talk, ReviewEvent } from "./growthApi";
import { Retro } from "./Retro";

const lena = { code: "lena", name: "Lena", title: "Team lead", staffId: "team-lead" };
const criteria = [
  { code: "PROBATION" as const, current: 1, needed: 1, met: true },
  { code: "TICKETS" as const, current: 4, needed: 6, met: false },
  { code: "QUALITY" as const, current: 75, needed: 60, met: true },
  { code: "SKILLS" as const, current: 1, needed: 2, met: false },
];
const job = (over: Partial<GrowthJob> = {}): GrowthJob => ({
  company: { code: "firm", name: "Firmacha" }, title: "Junior developer", kind: "JOB", level: "JUNIOR", pay: 9500, reviewer: lena,
  step: { type: "PROMOTED", level: "JUNIOR_PLUS", title: "Junior+ developer", criteria, met: false }, raise: { criteria: [criteria[1]!], percent: 5, top: false }, outcome: null, canAsk: true, left: 4, ...over,
});
const growth = (over: Partial<Growth> = {}): Growth => ({ level: "JUNIOR", closedLevels: ["SENIOR", "LEAD", "ENGINEERING_MANAGER", "TECHNICAL_DIRECTOR"], job: job(), history: [], rep: { total: 0, latest: [] }, ...over });
const event = (over: Partial<ReviewEvent> = {}): ReviewEvent => ({ id: "e", type: "REVIEWED", at: "2026-12-29T10:00:00Z", company: "Firmacha", title: "Junior developer", from: null, to: null, criteria, toLevel: "JUNIOR_PLUS", feedback: { from: lena, strengths: ["You read first."], advice: ["Try odd cases."] }, ...over });
const talk = (given: NonNullable<Talk["talk"]>["given"] = null): Talk => ({
  talk: {
    sprint: 2, closedAt: "2026-12-29T10:00:00Z", planned: 3, company: "Firmacha", finished: [{ code: "a", title: "The date", submissions: 1, hints: 0, qaFailed: 0 }, { code: "b", title: "The basket", submissions: 3, hints: 1, qaFailed: 1 }],
    lines: [{ person: lena, text: "Two of three." }], lastTime: "Ask sooner", well: [{ code: "small-steps", text: "Small steps" }], change: [{ code: "odd-cases", text: "Odd cases first" }], given,
  },
});

let host: HTMLDivElement;
let root: Root;
let answer: unknown;
const show = (path: string) => act(async () => root.render(<RouterProvider router={createMemoryRouter([{ path: "/career/growth", element: <GrowthPage /> }, { path: "/retro", element: <Retro /> }], { initialEntries: [path] })} />));
const text = () => host.textContent!;
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent!.trim().startsWith(label));
const click = (label: string) => act(async () => button(label)!.click());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  useCareerStore.setState({ load: vi.fn(async () => undefined) });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  vi.spyOn(api, "get").mockImplementation((async () => answer) as typeof api.get);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe("getting ahead", () => {
  it("shows what the next level asks for beside the records, and how to get what is missing", async () => {
    answer = growth();
    await show("/career/growth");
    for (const said of ["Your next step: Junior+ developer", "4 of 6", "75%, needed 60%", "Skills proven at the level Beginner", "1 of 2", "Pass a skill's test", "You are here", "Not open yet"]) expect(text()).toContain(said);
    // What is met needs no advice.
    expect(text()).not.toContain("It ends with a closed sprint");
    expect(host.querySelector("a[href='/skills']")).not.toBeNull();
    expect(host.querySelector("[aria-current=step]")!.textContent).toContain("Junior Developer");
  });

  it("asks for a review once, and shows what came of it", async () => {
    answer = growth({ job: job({ outcome: { type: "PROMOTED", pay: 13_000, ticketBonus: 900 } }) });
    await show("/career/growth");
    expect(text()).toContain("enough for the next level, with 13,000");
    const standing = { kind: "JOB" as const, ticketBonus: 700, company: null };
    const post = vi.spyOn(api, "post").mockResolvedValue(growth({
      level: "JUNIOR_PLUS", job: job({ level: "JUNIOR_PLUS", canAsk: false }),
      history: [event({ type: "PROMOTED", title: "Junior+ developer", from: { ...standing, level: "JUNIOR", pay: 9500 }, to: { ...standing, level: "JUNIOR_PLUS", pay: 13_000 } })],
      rep: { total: 5, latest: [{ source: "WORK_TICKET", amount: 3, at: "2026-12-29T10:00:00Z", title: "The date" }] },
    }));
    await click("Ask for the review");
    expect(post).toHaveBeenCalledWith("/employment/review");
    for (const said of ["Promoted: Junior+ developer", "9,500 → 13,000", "You read first.", "Try odd cases.", "5 REP", "Ticket: The date"]) expect(text()).toContain(said);
    expect(button("Ask for the review")).toBeUndefined();
    expect(text()).toContain("when you have closed another sprint");
    // A promotion lacked nothing.
    expect(text()).not.toContain("Still missing then");
  });

  it("names what was missing in a review that changed nothing", async () => {
    answer = growth({ history: [event()] });
    await show("/career/growth");
    expect(text()).toContain("Still missing then: Accepted tickets; Skills proven at the level Beginner");
  });

  it("works without a job, during an internship, at the top, and when the tickets are used up", async () => {
    const again = async (next: Growth) => {
      await act(async () => root.render(null));
      answer = next;
      await show("/career/growth");
    };
    await again(growth({ job: null }));
    expect(text()).toContain("A review needs a job");
    expect(button("Ask for the review")).toBeUndefined();
    await again(growth({ job: job({ kind: "INTERNSHIP", raise: null, step: { type: "TAKEN_ON", level: "JUNIOR", title: "Junior developer", criteria, met: false } }) }));
    expect(text()).toContain("Your next step: a permanent job");
    expect(text()).toContain("The pay of an internship is fixed");
    await again(growth({ level: "MIDDLE", job: job({ step: null, raise: { criteria: [], percent: 0, top: true }, left: 0 }) }));
    expect(text()).toContain("highest level that is open today");
    expect(text()).toContain("the most the company pays");
    expect(host.querySelector("a[href='/career/vacancies']")).not.toBeNull();
  });

  it("says why it was refused and reads the page again", async () => {
    answer = growth();
    await show("/career/growth");
    vi.spyOn(api, "post").mockRejectedValue(new ApiRequestError(409, "REVIEW_TOO_EARLY", "Close another sprint first"));
    await click("Ask for the review");
    expect(host.querySelector("[role=alert]")!.textContent).toBe("Close another sprint first");
    expect(api.get).toHaveBeenCalledTimes(2);
  });
});

describe("the talk after a sprint", () => {
  it("asks two questions, only sends both answers, and keeps the reply", async () => {
    answer = talk();
    await show("/retro");
    expect(host.querySelector("details")!.open).toBe(false);
    for (const said of ["Talk about sprint 2", "only if you like", "2 of 3 tickets", "accepted at once", "3 attempts", "Two of three.", "Last time you wanted to change this: Ask sooner"]) expect(text()).toContain(said);
    expect(button("Say it")!.disabled).toBe(true);
    const radio = (value: string) => act(async () => host.querySelector<HTMLInputElement>(`input[value='${value}']`)!.click());
    await radio("small-steps");
    expect(button("Say it")!.disabled).toBe(true);
    await radio("odd-cases");
    const post = vi.spyOn(api, "post").mockResolvedValue(talk({ well: "small-steps", change: "odd-cases", seen: true, reply: { person: lena, text: "Good choice." } }));
    await click("Say it");
    expect(post).toHaveBeenCalledWith("/employment/retro", { well: "small-steps", change: "odd-cases" });
    for (const said of ["You talked about sprint 2", "Went well: Small steps", "Next time: Odd cases first", "Your records of this sprint say the same.", "Good choice."]) expect(text()).toContain(said);
  });

  it("is not there without a closed sprint", async () => {
    answer = { talk: null };
    await show("/retro");
    expect(text()).toBe("");
  });
});

it("has words for every message of a review and a move", () => {
  const t = (key: Parameters<typeof translate>[0], values?: Parameters<typeof translate>[1]) => translate(key, values);
  for (const type of ["REVIEW_DONE", "TAKEN_ON", "PROMOTED", "PAY_RAISED", "COMPANY_CHANGED"]) {
    const { title, text: said } = messageText(t as never, String, "en", { id: "m", type, params: { company: "Firmacha", vacancy: { en: "Junior+ developer", uz: "", ru: "" }, amount: 13_000 }, readAt: null, createdAt: "" } as never);
    expect(title + said, type).not.toMatch(/[{}]|newer version|undefined/);
    expect(title + said, type).toContain("Firmacha");
  }
});

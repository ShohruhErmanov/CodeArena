// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, resetInput } from "@/features/character/input/inputStore";
import { useJobsStore } from "@/features/economy/jobs";
import { useEconomyStore } from "@/features/economy/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useNavigationStore } from "@/features/navigation/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import { careerApi, type CareerIdentity, type Inbox, type Message, type Mission, type MissionCode, type StepCode, type Tutorial } from "./api";
import { CareerLayer } from "./components/CareerLayer";
import { CareerPath } from "./components/CareerPath";
import { GuideTalk } from "./components/GuideTalk";
import HomeDesktop from "./components/HomeDesktop";
import { MessagesChip } from "./components/MessagesChip";
import { Messages } from "./components/Messages";
import MissionTracker from "./components/MissionTracker";
import { Missions } from "./components/Missions";
import { currentStep, tutorialRuns, useCareerStore } from "./store";
import { createWatch } from "./watch";

const refreshWallet = vi.hoisted(() => vi.fn());
vi.mock("@/features/economy/store", async (original) => ({ ...(await original<object>()), refreshWallet }));
const seen = vi.hoisted(() => ({ spot: null as { x: number; z: number } | null, yaw: 0 as number | null }));
vi.mock("@/features/character/playerSpot", () => ({ playerSpot: () => seen.spot, viewYaw: () => seen.yaw }));

const PLAN: [MissionCode, StepCode[], number][] = [
  ["welcome", ["move", "look", "talk-guide", "open-map"], 0],
  ["visit-home", ["go-home", "use-computer", "open-profile", "open-wallet", "open-inventory"], 0],
  ["understand-career", ["read-path", "quiz"], 250],
];
/** The tutorial with `at` steps of `current` done; earlier missions are complete, the last one never opens. */
const tutorial = (current: MissionCode | null, at = 0): Tutorial => {
  const now = current ? PLAN.findIndex(([code]) => code === current) : PLAN.length;
  const missions: Mission[] = PLAN.map(([code, steps, reward], i) => ({
    code, steps, reward, phase: 1, step: i < now ? steps.length : i === now ? at : 0,
    state: i < now ? "COMPLETED" : i > now ? "LOCKED" : at > 0 ? "IN_PROGRESS" : "AVAILABLE", completedAt: i < now ? "2026-12-26T10:00:00Z" : null,
  }));
  missions.push({ code: "apply", steps: ["submit-application"], reward: 250, phase: 3, step: 0, state: "CLOSED", completedAt: null });
  return { missions, current, ready: false, quiz: [{ code: "first-stage", options: ["offer", "application", "onboarding"] }, { code: "promotion", options: ["coins", "evidence", "waiting"] }] };
};
const identity: CareerIdentity = { level: "JUNIOR", status: "UNEMPLOYED", since: "2026-12-26T10:00:00Z", home: { code: "starter-home", acquiredAt: "2026-12-26T10:00:00Z", equipment: ["bed", "computer"] } };
const message = (id: string, over: Partial<Message> = {}): Message => ({ id, type: "WELCOME", params: {}, readAt: null, createdAt: "2026-12-26T10:00:00Z", ...over });
const inbox = (...items: Message[]): Inbox => ({ items, total: items.length, unread: items.filter((m) => !m.readAt).length });

const stores = [useCareerStore, useEconomyStore, useJobsStore, useInteriorStore, useInteractionStore, useNavigationStore, useSessionStore] as const;
const initials = stores.map((s) => s.getState());
let host: HTMLElement;
let app: Root;
/** The server of these tests: counts a step only when it is the one it waits for. */
let server: Tutorial;
let step: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  useLocaleStore.setState({ locale: "en" });
  useSessionStore.setState({ status: "authenticated", user: null });
  server = tutorial("welcome");
  vi.spyOn(careerApi, "identity").mockResolvedValue(identity);
  vi.spyOn(careerApi, "tutorial").mockImplementation(async () => server);
  vi.spyOn(careerApi, "messages").mockResolvedValue(inbox());
  step = vi.spyOn(careerApi, "step").mockImplementation(async (mission, code) => {
    const now = server.missions.find((m) => m.code === mission)!;
    if (server.current !== mission || now.steps[now.step] !== code) throw new ApiRequestError(409, "CONFLICT", "Not this step");
    const next = PLAN[PLAN.findIndex(([c]) => c === mission) + 1]?.[0] ?? null;
    server = now.step + 1 === now.steps.length ? tutorial(next) : tutorial(mission, now.step + 1);
    return server;
  });
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  document.body.replaceChildren();
  store().close();
  store().forget();
  stores.forEach((s, i) => (s.setState as (state: unknown, replace: true) => void)(initials[i], true));
  Object.assign(seen, { spot: null, yaw: 0 });
  resetInput();
  refreshWallet.mockClear();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const store = () => useCareerStore.getState();
const show = (node: ReactNode) => act(async () => app.render(<MemoryRouter>{node}</MemoryRouter>));
const text = () => host.textContent!.replace(/\u00a0/g, " ");
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!).includes(label))!;
const click = (label: string) => act(async () => button(label).click());
const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));
const told = () => step.mock.calls.map((call: unknown[]) => call[1]);

describe("telling the server what happened", () => {
  it("tells steps one after another in the server's order, also those that happened early", async () => {
    await store().load();
    store().note("look");
    store().note("open-map");
    await settle();
    expect(told()).toEqual([]);
    store().note("move");
    await settle();
    expect(told()).toEqual(["move", "look"]);
    expect(currentStep(store().tutorial)).toBe("talk-guide");
    store().note("talk-guide");
    await settle();
    expect(told()).toEqual(["move", "look", "talk-guide", "open-map"]);
    expect(store().tutorial!.current).toBe("visit-home");
    expect(store().news).toEqual({ serial: 1, mission: "welcome" });
  });

  it("asks nothing for steps of another mission, finished steps, and visitors", async () => {
    store().note("move");
    await store().load();
    store().note("go-home");
    store().note("move");
    await settle();
    store().note("move");
    await settle();
    expect(told()).toEqual(["move"]);
  });

  it("does not repeat a refused step, but catches up with the server and is quiet for a while", async () => {
    vi.useFakeTimers();
    await store().load();
    server = tutorial("visit-home");
    store().note("move");
    await vi.advanceTimersByTimeAsync(100);
    expect(store().tutorial!.current).toBe("visit-home");
    for (let i = 0; i < 10; i++) store().note("go-home");
    await vi.advanceTimersByTimeAsync(100);
    expect(told()).toEqual(["move"]);
    await vi.advanceTimersByTimeAsync(5000);
    store().note("go-home");
    await vi.advanceTimersByTimeAsync(0);
    expect(told()).toEqual(["move", "go-home"]);
  });

  it("tells it again after silence", async () => {
    vi.useFakeTimers();
    await store().load();
    step.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    store().note("move");
    await vi.advanceTimersByTimeAsync(4000);
    expect(currentStep(store().tutorial)).toBe("move");
    await vi.advanceTimersByTimeAsync(1500);
    expect(currentStep(store().tutorial)).toBe("look");
  });

  it("drops the answer to an account that has signed out", async () => {
    await store().load();
    let answer = (_: Tutorial) => {};
    step.mockImplementationOnce(() => new Promise<Tutorial>((resolve) => (answer = resolve)));
    store().note("move");
    store().forget();
    answer(tutorial("welcome", 1));
    await settle();
    expect(store().tutorial).toBeNull();
  });

  it("fetches the wallet and the messages when a mission was paid, and never counts coins itself", async () => {
    server = tutorial("understand-career", 1);
    await store().load();
    step.mockResolvedValueOnce({ ...tutorial(null), paid: 250 });
    await store().answer(["application", "evidence"]);
    expect(step).toHaveBeenLastCalledWith("understand-career", "quiz", ["application", "evidence"]);
    expect(refreshWallet).toHaveBeenCalledOnce();
    expect(careerApi.messages).toHaveBeenCalledTimes(2);
    expect(store().news?.mission).toBe("understand-career");
  });
});

describe("what the city sees", () => {
  const mission = (code: MissionCode, at = 0) => tutorial(code, at).missions.find((m) => m.code === code)!;
  it("counts walking and looking, not fast travel or driving", () => {
    const watch = createWatch();
    seen.spot = { x: 0, z: 0 };
    expect(watch(mission("welcome"))).toEqual([]);
    seen.spot = { x: 200, z: 0 };
    expect(watch(mission("welcome"))).toEqual([]);
    for (let i = 1; i <= 7; i++) {
      seen.spot = { x: 200 + i, z: 0 };
      seen.yaw = i * 0.05;
      watch(mission("welcome"));
    }
    expect(watch(mission("welcome"))).toEqual(["move"]);
    seen.yaw = 1.2;
    expect(watch(mission("welcome", 1))).toEqual(["look"]);
  });
  it("sees the home, and a building one stands at", () => {
    const watch = createWatch();
    useInteriorStore.setState({ insideId: "starter-home" });
    expect(watch(mission("visit-home"))).toEqual(["go-home"]);
    useInteractionStore.setState({ nearbyId: "innovation-hub" });
    const places: Mission = { code: "explore-companies", steps: ["visit-company-hq", "visit-innovation-hub"], step: 0, state: "AVAILABLE", reward: 0, completedAt: null, phase: 1 };
    expect(watch(places)).toEqual(["visit-innovation-hub"]);
  });
});

describe("the mission on the screen", () => {
  it("shows the step, leads the way when a step moves elsewhere, and gives way to a shift", async () => {
    server = tutorial("welcome", 3);
    await store().load();
    await show(<MissionTracker />);
    expect(text()).toContain("Welcome to the city4/4Open the city map");
    expect(useNavigationStore.getState().waypoint).toBeNull();
    await act(async () => store().note("open-map"));
    await settle();
    expect(text()).toContain("Your own home1/5");
    expect(useNavigationStore.getState().waypoint).toMatchObject({ x: -45.35, z: -203.4 });
    await act(async () => useJobsStore.setState({ shift: { id: "s" } as never }));
    expect(text()).toBe("");
  });

  it("lists closed missions as coming later, without a button", async () => {
    server = tutorial("visit-home");
    await store().load();
    await show(<Missions />);
    const closed = [...host.querySelectorAll("li")].find((li) => li.textContent!.includes("Apply for a job"))!;
    expect(closed.textContent).toContain("Comes later");
    expect(closed.querySelector("button")).toBeNull();
  });

  it("skips one mission, all of them only after a question, and plays one again", async () => {
    await store().load();
    const skip = vi.spyOn(careerApi, "skip").mockResolvedValue(tutorial("visit-home"));
    const skipAll = vi.spyOn(careerApi, "skipAll").mockResolvedValue(tutorial(null));
    const replay = vi.spyOn(careerApi, "replay").mockResolvedValue(tutorial("welcome"));
    await show(<Missions />);
    await click("Skip this mission");
    expect(skip).toHaveBeenCalledWith("welcome");
    await click("Skip the tutorial");
    expect(skipAll).not.toHaveBeenCalled();
    await act(async () => [...host.querySelectorAll("button")].find((b) => b.textContent === "Skip")!.click());
    expect(skipAll).toHaveBeenCalledOnce();
    expect(text()).toContain("You have finished everything that is open now.");
    await click("Play again");
    expect(replay).toHaveBeenCalledWith("welcome");
  });

  it("says what went wrong", async () => {
    await store().load();
    vi.spyOn(careerApi, "skip").mockRejectedValue(new ApiRequestError(409, "CONFLICT", "This mission is not open"));
    await show(<Missions />);
    await click("Skip this mission");
    expect(host.querySelector("[role=alert]")!.textContent).toContain("This mission is not open");
  });
});

describe("a mission done on a page", () => {
  const applying = (ready: boolean): Tutorial => {
    const all = tutorial(null);
    return { ...all, current: "apply", ready, missions: all.missions.map((m) => (m.code === "apply" ? { ...m, state: "AVAILABLE" } : m)) };
  };
  it("leads to the page, and keeps nobody from the introduction", async () => {
    server = applying(false);
    await store().load();
    await show(<MissionTracker />);
    expect(host.querySelector("a")!.getAttribute("href")).toBe("/career/vacancies");
    expect(tutorialRuns(store())).toBe(false);
    expect(step).not.toHaveBeenCalled();
  });
  it("is claimed once when the records show it", async () => {
    server = applying(true);
    step.mockImplementation(async () => (server = { ...tutorial(null), missions: applying(false).missions.map((m) => (m.code === "apply" ? { ...m, step: 1, state: "COMPLETED" } : m)), paid: 250 } as Tutorial));
    await store().load();
    await settle();
    expect(told()).toEqual(["submit-application"]);
    expect(store().news?.mission).toBe("apply");
    expect(refreshWallet).toHaveBeenCalled();
  });
  it("is not asked for again and again when the server refuses", async () => {
    server = applying(true);
    step.mockRejectedValue(new ApiRequestError(409, "TUTORIAL_NOT_PROVEN", "Not yet"));
    await store().load();
    await settle();
    await store().load();
    await settle();
    expect(told()).toHaveLength(1);
  });
});

describe("the guide", () => {
  it("introduces the city, counts the talk at its end, then names the next step", async () => {
    server = tutorial("welcome", 2);
    await store().load();
    await show(<GuideTalk />);
    await click("Next");
    await click("Next");
    expect(told()).toEqual([]);
    await click("Next");
    await settle();
    expect(told()).toEqual(["talk-guide"]);
    expect(text()).toContain("Your next step: Open the city map.");
  });
  it("invites visitors to an account and tells the server nothing", async () => {
    useSessionStore.setState({ status: "anonymous" });
    await show(<GuideTalk />);
    expect(host.querySelector("a")!.getAttribute("href")).toContain("/signin?mode=register");
    expect(step).not.toHaveBeenCalled();
  });
});

describe("the career path", () => {
  it("opens the questions after reading, marks the wrong ones and never shows which answer is right", async () => {
    server = tutorial("understand-career");
    await store().load();
    await show(<CareerPath />);
    expect(host.querySelector("form")).toBeNull();
    await click("I have read it");
    await settle();
    const submit = () => host.querySelector<HTMLButtonElement>("button[type=submit]")!;
    expect(submit().disabled).toBe(true);
    for (const value of ["offer", "evidence"]) await act(async () => host.querySelector<HTMLInputElement>(`input[value=${value}]`)!.click());
    step.mockResolvedValueOnce({ ...server, wrong: ["first-stage"] });
    await act(async () => submit().click());
    expect(step).toHaveBeenLastCalledWith("understand-career", "quiz", ["offer", "evidence"]);
    const [first, second] = [...host.querySelectorAll("fieldset")];
    expect(first!.textContent).toContain("Look at this one again");
    expect(second!.textContent).not.toContain("Look at this one again");
  });
});

describe("messages", () => {
  it("counts the unread ones on the bell, for the signed-in only", async () => {
    await show(<MessagesChip />);
    expect(host.querySelector("button")).toBeNull();
    await act(async () => useCareerStore.setState({ inbox: inbox(message("1"), message("2", { readAt: "x" })) }));
    expect(button("Messages").getAttribute("aria-label")).toBe("Messages: 1 new");
    await click("Messages");
    expect(store().view).toBe("messages");
  });
  it("shows a message in the reader's language, also one of an unknown kind, and marks all as read", async () => {
    vi.spyOn(careerApi, "readAll").mockResolvedValue({ unread: 0 });
    useCareerStore.setState({ inbox: inbox(message("1"), message("2", { type: "TUTORIAL_REWARD", params: { mission: "understand-career", amount: 250 } }), message("3", { type: "FROM_THE_FUTURE" })) });
    await show(<Messages />);
    expect(text()).toContain("Mission complete: How a career works");
    expect(text()).toContain("250 CA Coins have been added");
    expect(text()).toContain("needs a newer version of the page");
    await act(async () => useCareerStore.setState({ inbox: inbox(message("4", { type: "APPLICATION_OFFER", readAt: "x", params: { application: "a1", company: "Firmacha", vacancy: { en: "Junior developer", uz: "Junior dasturchi", ru: "Младший разработчик" } } }), message("2", { type: "TUTORIAL_REWARD", params: { mission: "understand-career", amount: 250 } })) }));
    expect(text()).toContain("An offer from Firmacha");
    expect(text()).toContain("Junior developer");
    expect(host.querySelector("a")!.getAttribute("href")).toBe("/career/applications/a1");
    await act(async () => useLocaleStore.setState({ locale: "uz" }));
    expect(text()).toContain("Topshiriq bajarildi: Karyera qanday quriladi");
    await act(async () => useLocaleStore.setState({ locale: "en" }));
    await click("Mark all as read");
    expect(store().inbox!.unread).toBe(0);
  });
  it("lists no message twice when a new one moved the pages", async () => {
    const first = Array.from({ length: 20 }, (_, i) => message(String(40 - i)));
    useCareerStore.setState({ inbox: { items: first, total: 21, unread: 0 } });
    vi.mocked(careerApi.messages).mockResolvedValue({ items: [message("21"), message("20")], total: 22, unread: 0 });
    await store().moreMessages();
    expect(careerApi.messages).toHaveBeenCalledWith(2);
    expect(store().inbox!.items).toHaveLength(21);
  });
});

describe("the computer at home", () => {
  it("opens its programs and reports the steps in the server's order", async () => {
    server = tutorial("visit-home", 1);
    await store().load();
    await show(<HomeDesktop />);
    await click("Belongings");
    expect(text()).not.toContain("NaN");
    await click("Wallet");
    await click("Profile");
    await settle();
    expect(told()).toEqual(["use-computer", "open-profile", "open-wallet", "open-inventory"]);
    expect(text()).toContain("Junior Developer");
    expect(text()).toContain("Looking for a job");
  });
  it("asks visitors to sign in and shows no numbers", async () => {
    useSessionStore.setState({ status: "anonymous" });
    await show(<HomeDesktop />);
    expect(host.querySelector("nav")).toBeNull();
    expect(host.querySelector("a")!.getAttribute("href")).toContain("/signin");
  });
});

describe("on every page", () => {
  it("loads with the account, announces a finished mission for a while, and forgets with it", async () => {
    vi.useFakeTimers();
    useSessionStore.setState({ status: "authenticated", user: { id: "u1" } as never });
    server = tutorial("welcome", 3);
    await show(<CareerLayer onWorld />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)));
    expect(store().identity).toEqual(identity);
    await act(async () => {
      store().note("open-map");
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(text()).toContain("Mission complete: Welcome to the city");
    await act(async () => void (await vi.advanceTimersByTimeAsync(5100)));
    expect(text()).toBe("");
    await act(async () => useSessionStore.setState({ status: "anonymous", user: null }));
    expect(store()).toMatchObject({ identity: null, tutorial: null, inbox: null });
  });
  it("pauses the player while its window is open, and only gives back what it took", () => {
    store().open("missions");
    expect(inputStore.getState().enabled).toBe(false);
    store().open("path");
    store().close();
    expect(inputStore.getState().enabled).toBe(true);
  });
});

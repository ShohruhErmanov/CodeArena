// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, resetInput, setInputEnabled } from "@/features/character/input/inputStore";
import { useJobsStore } from "@/features/economy/jobs";
import { useEconomyStore } from "@/features/economy/store";
import { resolveCircle } from "@/features/character/physics/collision";
import { COMPUTERS } from "@/features/interiors/computers/computers";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { INTERIORS } from "@/features/interiors/plans";
import { FLOOR_Y, interiorWorld, toWorld } from "@/features/interiors/room";
import { INTERIOR_SPOTS } from "@/features/interiors/spots";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useNavigationStore } from "@/features/navigation/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import { careerApi, type CareerIdentity, type Inbox, type Message, type Mission, type MissionCode, type StepCode, type Tutorial } from "./api";
import { callAboutMission } from "./briefing";
import { Briefing } from "./components/Briefing";
import { CareerLayer } from "./components/CareerLayer";
import CareerWindow from "./components/CareerWindow";
import { CareerPath } from "./components/CareerPath";
import { GuideTalk } from "./components/GuideTalk";
import HomeDesktop from "./components/HomeDesktop";
import { MessagesChip } from "./components/MessagesChip";
import { Messages } from "./components/Messages";
import MissionTracker from "./components/MissionTracker";
import { Missions } from "./components/Missions";
import { roomObjective } from "./roomObjective";
import { beginsAtHome, startAtHome } from "./startAtHome";
import { currentStep, tutorialRuns, useCareerStore } from "./store";
import { createWatch } from "./watch";

const refreshWallet = vi.hoisted(() => vi.fn());
vi.mock("@/features/economy/store", async (original) => ({ ...(await original<object>()), refreshWallet }));
const seen = vi.hoisted(() => ({ spot: null as { x: number; z: number } | null, yaw: 0 as number | null }));
vi.mock("@/features/character/playerSpot", () => ({ playerSpot: () => seen.spot, viewYaw: () => seen.yaw }));

const PLAN: [MissionCode, StepCode[], number][] = [
  ["welcome", ["move", "look"], 0],
  ["visit-home", ["use-computer", "open-profile", "open-wallet", "open-inventory"], 0],
  ["understand-career", ["read-path", "quiz"], 250],
  ["into-the-city", ["leave-home", "open-map", "talk-guide"], 0],
  ["first-lesson", ["visit-frontend-campus", "solve-challenge"], 0],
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

const stores = [useCareerStore, useEconomyStore, useJobsStore, useInteriorStore, useInteractionStore, useNavigationStore, useSessionStore, useWorldStore] as const;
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
    server = tutorial("visit-home");
    await store().load();
    store().note("open-profile");
    store().note("open-inventory");
    await settle();
    expect(told()).toEqual([]);
    store().note("use-computer");
    await settle();
    expect(told()).toEqual(["use-computer", "open-profile"]);
    expect(currentStep(store().tutorial)).toBe("open-wallet");
    store().note("open-wallet");
    await settle();
    expect(told()).toEqual(["use-computer", "open-profile", "open-wallet", "open-inventory"]);
    expect(store().tutorial!.current).toBe("understand-career");
    expect(store().news).toEqual({ serial: 1, mission: "visit-home" });
  });

  it("asks nothing for steps of another mission, finished steps, and visitors", async () => {
    store().note("move");
    await store().load();
    store().note("use-computer");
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
    for (let i = 0; i < 10; i++) store().note("use-computer");
    await vi.advanceTimersByTimeAsync(100);
    expect(told()).toEqual(["move"]);
    await vi.advanceTimersByTimeAsync(5000);
    store().note("use-computer");
    await vi.advanceTimersByTimeAsync(0);
    expect(told()).toEqual(["move", "use-computer"]);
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
  it("sees that the player has gone out, and a building one stands at", () => {
    const watch = createWatch();
    useInteriorStore.setState({ insideId: "starter-home" });
    expect(watch(mission("into-the-city"))).toEqual([]);
    useInteriorStore.setState({ insideId: null });
    expect(watch(mission("into-the-city"))).toEqual(["leave-home"]);
    useInteractionStore.setState({ nearbyId: "innovation-hub" });
    const places: Mission = { code: "explore-companies", steps: ["visit-company-hq", "visit-innovation-hub"], step: 0, state: "AVAILABLE", reward: 0, completedAt: null, phase: 1 };
    expect(watch(places)).toEqual(["visit-innovation-hub"]);
  });
});

describe("the mission on the screen", () => {
  it("shows the step, leads the way when a step moves elsewhere, and gives way to a shift", async () => {
    server = tutorial("into-the-city", 1);
    await store().load();
    await show(<MissionTracker />);
    expect(text()).toContain("Out into the city2/3Open the city mapClick the small map");
    expect(text()).toContain("Mission 4 of 6");
    expect(useNavigationStore.getState().waypoint).toBeNull();
    await act(async () => store().note("open-map"));
    await settle();
    expect(text()).toContain("Talk to the guide on the plaza");
    expect(useNavigationStore.getState().waypoint).toMatchObject({ x: 2, z: 18.6 });
    // The next step takes the place of a way it has set itself.
    await act(async () => store().note("talk-guide"));
    await settle();
    expect(useNavigationStore.getState().waypoint).toMatchObject({ place: { kind: "location", id: "frontend-lesson-1" } });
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

describe("a way the player has chosen", () => {
  it("is left alone when the step changes", async () => {
    server = tutorial("into-the-city", 1);
    await store().load();
    await show(<MissionTracker />);
    useNavigationStore.getState().setWaypoint({ x: 1, y: 0, z: 1, place: { kind: "point" } });
    await act(async () => store().note("open-map"));
    await settle();
    expect(useNavigationStore.getState().waypoint).toMatchObject({ x: 1, z: 1 });
  });
});

describe("the call before a mission", () => {
  const ring = () => act(async () => callAboutMission());
  beforeEach(() => useWorldStore.setState({ cityOpen: true }));
  it("says why, how and with which steps, once per mission, and pauses the player meanwhile", async () => {
    server = tutorial("into-the-city");
    await store().load();
    await ring();
    expect(store().view).toBe("briefing");
    expect(inputStore.getState().enabled).toBe(false);
    await show(<Briefing />);
    for (const words of ["Mission 4 of 6", "Now the city.", "come and see me on the plaza", "1Go out", "3Talk to the guide"]) expect(text()).toContain(words);
    await click("Let's go");
    expect(inputStore.getState().enabled).toBe(true);
    await ring();
    expect(store().view).toBeNull();
    server = tutorial("first-lesson");
    await store().load();
    await ring();
    expect(store().view).toBe("briefing");
    await click("Show the way");
    expect(store().view).toBeNull();
    expect(useNavigationStore.getState().waypoint).toMatchObject({ place: { id: "frontend-lesson-1" } });
  });
  it("does not come twice when the mission changed while the card was open", async () => {
    server = tutorial("into-the-city");
    await store().load();
    await ring();
    server = tutorial("first-lesson");
    await store().load();
    await show(<Briefing />);
    expect(text()).toContain("Your first lesson");
    await click("Let's go");
    await ring();
    expect(store().view).toBeNull();
  });
  it("is not closed by the end of a drag that began in the city", async () => {
    await store().load();
    await ring();
    await show(<CareerWindow view="briefing" />);
    await act(async () => host.querySelector<HTMLElement>("[role=dialog]")!.parentElement!.click());
    expect(store().view).toBe("briefing");
    await show(<CareerWindow view="guide" />);
    await act(async () => host.querySelector<HTMLElement>("[role=dialog]")!.parentElement!.click());
    expect(store().view).toBeNull();
  });
  it("waits while the city is loading, a window is open or a door is passed, and does not come in the middle of a mission", async () => {
    await store().load();
    const quiet = async (change: () => void, back: () => void) => {
      change();
      await ring();
      expect(store().view).toBeNull();
      back();
    };
    await quiet(() => useWorldStore.setState({ cityOpen: false }), () => useWorldStore.setState({ cityOpen: true }));
    await quiet(() => setInputEnabled(false), () => setInputEnabled(true));
    await quiet(() => useInteriorStore.setState({ phase: "loading" }), () => useInteriorStore.setState({ phase: "idle" }));
    server = tutorial("welcome", 1);
    await store().load();
    await ring();
    expect(store().view).toBeNull();
  });
});

describe("the first morning", () => {
  const player = (id: string) => useSessionStore.setState({ status: "authenticated", user: { id } as never });
  it("begins at home under the loading screen, once per visit", async () => {
    player("new");
    startAtHome(); // the server has not answered yet
    expect(useInteriorStore.getState().insideId).toBeNull();
    await store().load();
    startAtHome();
    expect(useInteriorStore.getState()).toMatchObject({ insideId: "starter-home", phase: "loading", starting: true });
    useInteriorStore.getState().ready();
    expect(useInteriorStore.getState()).toMatchObject({ phase: "opening", starting: false });
    useInteriorStore.getState().reset();
    startAtHome();
    expect(useInteriorStore.getState().insideId).toBeNull();
  });
  it("goes in from the city when the server answers late", async () => {
    player("late");
    useWorldStore.setState({ cityOpen: true });
    await store().load();
    startAtHome();
    expect(useInteriorStore.getState()).toMatchObject({ phase: "closing", targetId: "starter-home", starting: false });
    useInteriorStore.getState().reset();
  });
  it("moves nobody who is further on or plays a mission again", async () => {
    player("further");
    server = tutorial("into-the-city");
    await store().load();
    startAtHome();
    expect(useInteriorStore.getState().phase).toBe("idle");
    const again = tutorial("welcome");
    again.missions[0]!.completedAt = "2026-12-26T10:00:00Z";
    expect(beginsAtHome(again)).toBe(false);
    expect(beginsAtHome(tutorial("understand-career", 1))).toBe(true);
  });
  it("marks the computer, then the door, and nothing in a home that is not the player's", () => {
    const [seat] = COMPUTERS["starter-home"];
    expect(roomObjective("starter-home", "use-computer")).toEqual(seat!.seat);
    expect(roomObjective("starter-home", "quiz")).toEqual(seat!.seat);
    const door = INTERIOR_SPOTS["starter-home"].find((s) => s.kind === "exit")!.point;
    for (const code of ["leave-home", "talk-guide", "visit-frontend-campus"] as const) expect(roomObjective("starter-home", code)).toEqual(door);
    expect(roomObjective("starter-home", "move")).toBeNull();
    expect(roomObjective("premium-apartment", "leave-home")).toBeNull();
  });
  it("has room to stand beside the bed", () => {
    const { wake } = INTERIORS["starter-home"];
    const [x, z] = toWorld(INTERIORS["starter-home"], wake!.x, wake!.z);
    const free = resolveCircle(interiorWorld("starter-home"), x, z, 0.4, FLOOR_Y, 0.3);
    expect(Math.hypot(free.x - x, free.z - z)).toBeLessThan(0.01);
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
  it("introduces the city, counts the talk at its end and leaves the rest to the next briefing", async () => {
    server = tutorial("into-the-city", 2);
    await store().load();
    store().open("guide");
    await show(<GuideTalk />);
    await click("Next");
    await click("Next");
    expect(told()).toEqual([]);
    await click("Next");
    await settle();
    expect(told()).toEqual(["talk-guide"]);
    expect(store().view).toBeNull();
    app.unmount();
    app = createRoot(host);
    await show(<GuideTalk />);
    expect(text()).toContain("Your next step: Go to the first lesson on the Frontend campus.");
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
    server = tutorial("visit-home");
    await store().load();
    await show(<HomeDesktop />);
    await settle();
    // What to open now stands above the programs and at the program itself.
    expect(text()).toContain("Open Profile on your computer");
    expect([...host.querySelectorAll("nav button")].filter((b) => b.textContent!.includes("Now")).map((b) => b.textContent)).toEqual(["Profile Now"]);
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
    server = tutorial("into-the-city", 2);
    await show(<CareerLayer onWorld />);
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)));
    expect(store().identity).toEqual(identity);
    await act(async () => {
      store().note("talk-guide");
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(text()).toContain("Mission complete: Out into the city");
    await act(async () => void (await vi.advanceTimersByTimeAsync(5100)));
    expect(text()).toBe("");
    await act(async () => useSessionStore.setState({ status: "anonymous", user: null }));
    expect(store()).toMatchObject({ identity: null, tutorial: null, inbox: null });
  });
  it("shows the step on pages outside the city, with the way back, until it is hidden", async () => {
    useSessionStore.setState({ status: "authenticated", user: { id: "u2" } as never });
    server = tutorial("into-the-city", 1);
    await import("./components/MissionBar");
    await act(async () => app.render(<MemoryRouter initialEntries={["/skills"]}><CareerLayer onWorld={false} /></MemoryRouter>));
    for (let i = 0; i < 20 && !text(); i++) await settle();
    expect(text()).toContain("Open the city map");
    expect(host.querySelector("a")!.getAttribute("href")).toBe("/");
    await click("Hide until the next step");
    expect(text()).toBe("");
  });
  it("stays silent on the sign-in and staff pages", async () => {
    await store().load();
    await act(async () => app.render(<MemoryRouter initialEntries={["/admin/assessments"]}><CareerLayer onWorld={false} /></MemoryRouter>));
    await settle();
    expect(text()).toBe("");
  });
  it("counts a page that only has to be opened, and looks at the records again when something was paid", async () => {
    const last = tutorial(null);
    server = { ...last, current: "getting-ahead", missions: [...last.missions, { code: "getting-ahead", steps: ["open-growth", "open-homes"], step: 0, state: "AVAILABLE", reward: 0, completedAt: null, phase: 8 }] };
    step.mockImplementation(async () => server);
    useSessionStore.setState({ status: "authenticated", user: { id: "u3" } as never });
    await act(async () => app.render(<MemoryRouter initialEntries={["/career/growth"]}><CareerLayer onWorld={false} /></MemoryRouter>));
    await act(async () => void (await vi.waitFor(() => expect(told()).toEqual(["open-growth"]))));
    const before = vi.mocked(careerApi.tutorial).mock.calls.length;
    await act(async () => useEconomyStore.setState({ wallet: { balance: 5, recent: [], effects: [] } as never }));
    expect(vi.mocked(careerApi.tutorial).mock.calls.length).toBe(before + 1);
  });
  it("pauses the player while its window is open, and only gives back what it took", () => {
    store().open("missions");
    expect(inputStore.getState().enabled).toBe(false);
    store().open("path");
    store().close();
    expect(inputStore.getState().enabled).toBe(true);
  });
});

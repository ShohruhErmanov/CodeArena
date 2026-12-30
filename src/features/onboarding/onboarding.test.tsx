// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, resetInput } from "@/features/character/input/inputStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useCareerStore } from "@/features/career/store";
import { useJobsStore } from "@/features/economy/jobs";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { LOCATIONS } from "@/features/locations/registry/locations";
import { Navigator } from "@/features/navigation/navigator";
import { planRoute } from "@/features/navigation/route/planner";
import { useNavigationStore } from "@/features/navigation/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import type { MissionCode } from "@/features/career/api";
import { DIRECTIONS, onboardingApi, type Direction, type OnboardingEvent, type Progress } from "./api";
import OnboardingLayer from "./components/OnboardingLayer";
import { ARRIVAL_RADIUS, destinationOf } from "./journey";
import { useOnboardingStore } from "./store";

const spot = vi.hoisted(() => ({ value: null as { x: number; z: number; yaw: number } | null }));
vi.mock("@/features/character/playerSpot", () => ({ playerSpot: () => spot.value }));

const stores = [useSessionStore, useNavigationStore, useWorldStore, useCameraStore, useVehicleStore, useInteractionStore, useJobsStore, useLocaleStore, useCareerStore] as const;
const initials = stores.map((s) => s.getState());
let host: HTMLElement;
let app: Root;
/** The server's row; null: an older account. */
let row: Omit<Progress, "changed"> | null;
let sent: OnboardingEvent[];
let user = 0;

/** What the server does with the steps these tests take (its own rules: backend/test/unit/onboarding.test.ts). */
function server(event: OnboardingEvent): Progress | null {
  sent.push(event);
  if (!row) return null;
  const before = row;
  const is = (...list: string[]) => list.includes(before.status);
  if (event.event === "INTRO_SHOWN" && is("NOT_STARTED")) row = { ...row, status: "INTRO_SHOWN" };
  if (event.event === "DETAILS_VIEWED" && is("NOT_STARTED", "INTRO_SHOWN")) row = { ...row, status: "DETAILS_VIEWED" };
  if (event.event === "DISMISSED" && is("NOT_STARTED", "INTRO_SHOWN", "DETAILS_VIEWED")) row = { ...row, status: "SKIPPED" };
  if (event.event === "DESTINATION_ACCEPTED" && !is("COMPLETED")) row = { status: "NAVIGATION_ACTIVE", direction: event.direction };
  if (event.event === "NAVIGATION_PAUSED" && is("NAVIGATION_ACTIVE")) row = { ...row, status: "DESTINATION_SELECTED" };
  if (event.event === "ARRIVED" && is("NAVIGATION_ACTIVE", "DESTINATION_SELECTED")) row = { status: "COMPLETED", direction: event.direction };
  return { ...row, changed: row !== before };
}

/** The mission the tutorial waits for; null: played or skipped. */
const tutorial = (current: MissionCode | null, phase = 1) => useCareerStore.setState({ tutorial: { missions: current ? [{ code: current, steps: [], step: 0, state: "AVAILABLE", reward: 0, completedAt: null, phase }] : [], current, quiz: [], ready: false } });
const render = () => act(async () => app.render(<MemoryRouter><OnboardingLayer /></MemoryRouter>));
const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const text = () => document.body.textContent!;
const button = (label: string) => [...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!).includes(label));
const click = async (label: string) => {
  await act(async () => button(label)!.click());
  // The window's code comes on demand.
  await act(async () => void (await vi.dynamicImportSettled()));
};
const place = (direction: Direction) => destinationOf(direction)!.point;
const stand = (x: number, z: number) => void (spot.value = { x, z, yaw: 0 });
const waypoint = () => useNavigationStore.getState().waypoint;
/** The page is opened again: everything but the server forgets. */
async function reload() {
  await act(async () => app.unmount());
  await act(async () => void (await useOnboardingStore.getState().load(null)));
  useNavigationStore.getState().clear();
  app = createRoot(host);
  await render();
  await wait(3200);
}
const accept = async (direction: Direction) => {
  await click("Earn money!");
  await click("Yes, take me there");
  await click(direction === "FRONTEND" ? "Show the way: Frontend" : "Show the way: Backend");
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  row = { status: "NOT_STARTED", direction: null };
  sent = [];
  user += 1;
  stand(0, 23);
  vi.spyOn(onboardingApi, "progress").mockImplementation(async () => row && { ...row, changed: false });
  vi.spyOn(onboardingApi, "record").mockImplementation(async (event) => server(event));
  useLocaleStore.setState({ locale: "en" });
  useSessionStore.setState({ status: "authenticated", user: { id: `u${user}`, email: "", role: "STUDENT", createdAt: "", profile: null } });
  useWorldStore.setState({ viewMode: "3d", sceneReady: true, cityOpen: true, rendererStatus: "ready" });
  useCameraStore.setState({ mode: "explore" });
  tutorial(null);
  host = document.body.appendChild(document.createElement("div"));
  app = createRoot(host);
});
afterEach(async () => {
  await act(async () => app.unmount());
  await useOnboardingStore.getState().load(null);
  document.body.replaceChildren();
  stores.forEach((s, i) => (s.setState as (state: unknown, replace: true) => void)(initials[i], true));
  resetInput();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("who is welcomed, and when", () => {
  it("welcomes a new player once the city is seen, without stopping them", async () => {
    useWorldStore.setState({ cityOpen: false });
    await render();
    await wait(5000);
    expect(text()).not.toContain("Earn money!");
    await act(async () => useWorldStore.setState({ cityOpen: true }));
    await wait(1600);
    expect(text()).toContain("Earn money!");
    expect(inputStore.getState().enabled).toBe(true);
  });

  it("speaks Uzbek", async () => {
    useLocaleStore.setState({ locale: "uz" });
    await render();
    await wait(1600);
    expect(text()).toContain("Pul ishlang!");
  });

  it("comes back on the next visit until the player has answered", async () => {
    await render();
    await wait(1600);
    await reload();
    expect(text()).toContain("Earn money!");
    expect(sent.filter((e) => e.event === "INTRO_SHOWN")).toHaveLength(1);
    await click("Close");
    await wait(1600);
    expect(text()).not.toContain("Earn money!");
    expect(row!.status).toBe("SKIPPED");
    await reload();
    expect(text()).not.toContain("Earn money!");
  });

  it("makes room for a running shift", async () => {
    useJobsStore.setState({ shift: {} as NonNullable<ReturnType<typeof useJobsStore.getState>["shift"]> });
    await render();
    await wait(2000);
    expect(text()).not.toContain("Earn money!");
    await act(async () => useJobsStore.setState({ shift: null }));
    expect(text()).toContain("Earn money!");
  });

  it("waits until the tutorial is over, and for its answer", async () => {
    useCareerStore.setState({ tutorial: null, problem: null });
    await render();
    await wait(5000);
    expect(text()).not.toContain("Earn money!");
    await act(async () => tutorial("welcome"));
    await wait(5000);
    expect(text()).not.toContain("Earn money!");
    expect(sent).toEqual([]);
    await act(async () => tutorial(null));
    await wait(1600);
    expect(text()).toContain("Earn money!");
    // Played again from the menu: the notice makes room.
    await act(async () => tutorial("welcome"));
    await wait(300);
    expect(text()).not.toContain("Earn money!");
  });

  it("says nothing to whoever has solved a first challenge with the guide", async () => {
    tutorial("prove-skills", 3);
    useCareerStore.setState((s) => ({ tutorial: { ...s.tutorial!, missions: [...s.tutorial!.missions, { code: "first-lesson", steps: [], step: 0, state: "COMPLETED", reward: 0, completedAt: "x", phase: 1 }] } }));
    await render();
    await wait(5000);
    expect(text()).not.toContain("Earn money!");
    expect(sent).toEqual([]);
  });

  it("does not wait for a tutorial whose server does not answer", async () => {
    useCareerStore.setState({ tutorial: null, problem: "No answer" });
    await render();
    await wait(1600);
    expect(text()).toContain("Earn money!");
  });

  it("leaves older accounts and visitors alone", async () => {
    row = null;
    await render();
    await wait(5000);
    expect(text()).not.toContain("Earn money!");
    await act(async () => useSessionStore.setState({ status: "anonymous", user: null }));
    await wait(5000);
    expect(text()).not.toContain("Earn money!");
    expect(sent).toHaveLength(0);
    expect(onboardingApi.progress).toHaveBeenCalledTimes(1);
  });

  it("waits while another window is open", async () => {
    await render();
    await act(async () => useInteractionStore.getState().open("learning-academy"));
    await wait(5000);
    expect(sent).toHaveLength(0);
    await act(async () => useInteractionStore.getState().close());
    await wait(1600);
    expect(text()).toContain("Earn money!");
  });
});

describe("the guide", () => {
  it("closes with Not now, gives the player back and does not come again", async () => {
    await render();
    await wait(1600);
    await click("Earn money!");
    expect(text()).toContain("How do you earn money in CodeArena?");
    expect(inputStore.getState().enabled).toBe(false);
    await click("Not now");
    await wait(300);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(inputStore.getState().enabled).toBe(true);
    expect(row!.status).toBe("SKIPPED");
    await reload();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(waypoint()).toBeNull();
  });

  it("offers the lessons themselves where the 3D city cannot be shown", async () => {
    useWorldStore.setState({ rendererStatus: "unsupported", cityOpen: false });
    await render();
    await wait(1600);
    await click("Earn money!");
    await click("Yes, take me there");
    expect([...document.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["/practice/html", "/practice/backend"]);
  });
});

describe("the way there", () => {
  it.each(DIRECTIONS)("%s: sets the destination in the city's GPS, and greets on arrival", async (direction) => {
    await render();
    await wait(1600);
    await accept(direction);
    const [x, z] = place(direction);
    expect(waypoint()).toMatchObject({ x, z, place: { kind: "education", id: direction } });
    expect(row).toEqual({ status: "NAVIGATION_ACTIVE", direction });
    expect(inputStore.getState().enabled).toBe(true);
    stand(x + ARRIVAL_RADIUS + 3, z);
    await wait(1000);
    expect(row!.status).toBe("NAVIGATION_ACTIVE");
    stand(x + 3, z);
    await wait(1000);
    expect(waypoint()).toBeNull();
    expect(row).toEqual({ status: "COMPLETED", direction });
    expect(text()).toContain(direction === "FRONTEND" ? "Welcome to the Frontend campus!" : "Welcome to the Backend campus!");
    await click("Start learning");
    expect(useInteractionStore.getState().openId).toBe(destinationOf(direction)!.id);
    await wait(300);
    expect(text()).not.toContain("Welcome to the");
    await reload();
    expect(waypoint()).toBeNull();
    expect(sent.filter((e) => e.event === "ARRIVED")).toHaveLength(1);
  });

  it("comes back after a reload", async () => {
    await render();
    await wait(1600);
    await accept("BACKEND");
    await reload();
    expect(waypoint()?.place).toEqual({ kind: "education", id: "BACKEND" });
    expect(sent.filter((e) => e.event === "DESTINATION_ACCEPTED")).toHaveLength(1);
  });

  it("stays off once the player switched it off, and still greets who comes by another way", async () => {
    await render();
    await wait(1600);
    await accept("FRONTEND");
    await act(async () => useNavigationStore.getState().clear());
    expect(row).toEqual({ status: "DESTINATION_SELECTED", direction: "FRONTEND" });
    await reload();
    expect(waypoint()).toBeNull();
    // The notice is back, and the guide opens at the choice, to go on.
    await click("Earn money!");
    expect(text()).toContain("Where shall we go?");
    await click("Not now");
    expect(row!.status).toBe("DESTINATION_SELECTED");
    stand(...place("FRONTEND"));
    await wait(1000);
    expect(row!.status).toBe("COMPLETED");
  });

  it("does not take the route of a job away", async () => {
    row = { status: "NAVIGATION_ACTIVE", direction: "BACKEND" };
    useNavigationStore.getState().setWaypoint({ x: 1, y: 0, z: 2, place: { kind: "point" } });
    await render();
    await wait(3200);
    expect(waypoint()!.place.kind).toBe("point");
  });

  it("changes to the other campus without a pause between", async () => {
    await render();
    await wait(1600);
    await accept("FRONTEND");
    await act(async () => useOnboardingStore.getState().openGuide());
    await click("Show the way: Backend");
    expect(row).toEqual({ status: "NAVIGATION_ACTIVE", direction: "BACKEND" });
    expect(sent.some((e) => e.event === "NAVIGATION_PAUSED")).toBe(false);
  });

  it("does not greet a car that drives by, but one whose route has ended", async () => {
    await render();
    await wait(1600);
    await accept("BACKEND");
    const [x, z] = place("BACKEND");
    useVehicleStore.setState({ phase: "seated", speedKmh: 50 });
    stand(x, z);
    await wait(1000);
    expect(row!.status).toBe("NAVIGATION_ACTIVE");
    stand(x + 20, z);
    await act(async () => useNavigationStore.setState({ status: "arrived", waypoint: null }));
    expect(row!.status).toBe("COMPLETED");
    expect(text()).toContain("Get out of the car");
  });

  it("works for older accounts too, which the server keeps nothing about", async () => {
    row = null;
    await render();
    await wait(100);
    await act(async () => useOnboardingStore.getState().openGuide());
    await act(async () => void (await vi.dynamicImportSettled()));
    await click("Yes, take me there");
    await click("Show the way: Backend");
    stand(...place("BACKEND"));
    await wait(1000);
    expect(text()).toContain("Welcome to the Backend campus!");
    expect(sent).toHaveLength(0);
  });
});

describe("a server that does not answer", () => {
  it("does not stop the journey; the steps are sent later, in order", async () => {
    await render();
    await wait(1600);
    vi.mocked(onboardingApi.record).mockRejectedValue(new ApiRequestError(0, "NETWORK_ERROR", "down"));
    await accept("BACKEND");
    expect(waypoint()).not.toBeNull();
    vi.mocked(onboardingApi.record).mockImplementation(async (event) => server(event));
    await wait(15_100);
    expect(sent.map((e) => e.event)).toEqual(["INTRO_SHOWN", "DETAILS_VIEWED", "DESTINATION_ACCEPTED"]);
    expect(row!.status).toBe("NAVIGATION_ACTIVE");
  });

  it("does not carry one account's steps over to another", async () => {
    await render();
    await wait(1600);
    vi.mocked(onboardingApi.record).mockRejectedValue(new ApiRequestError(0, "NETWORK_ERROR", "down"));
    await accept("BACKEND");
    row = { status: "COMPLETED", direction: "FRONTEND" };
    vi.mocked(onboardingApi.record).mockImplementation(async (event) => server(event));
    sent = [];
    await act(async () => useSessionStore.setState({ user: { id: "someone-else", email: "", role: "STUDENT", createdAt: "", profile: null } }));
    await wait(20_000);
    expect(sent).toHaveLength(0);
    expect(waypoint()).toBeNull();
  });
});

describe("the destinations in the city", () => {
  const starts = [[0, 23], ...LOCATIONS.map((l) => l.point), [402, -325], [110, 240]] as const;
  it.each(DIRECTIONS)("%s can be reached from everywhere, on foot and by car", (direction) => {
    const [x, z] = place(direction);
    for (const [fromX, fromZ] of starts) {
      for (const transport of ["walk", "car"] as const) {
        const outcome = planRoute({ x: fromX, z: fromZ, yaw: 0 }, { x, z }, transport);
        expect(outcome.ok, `${transport} from ${fromX}, ${fromZ}`).toBe(true);
        if (!outcome.ok || transport === "car") continue;
        const [endX, endZ] = outcome.route.end;
        expect(Math.hypot(endX - x, endZ - z)).toBeLessThan(ARRIVAL_RADIUS);
      }
    }
  });

  it("the route followed on foot ends in the greeting", async () => {
    await render();
    await wait(1600);
    await accept("BACKEND");
    const navigator = new Navigator();
    await act(async () => navigator.look(0, spot.value, "walk"));
    const { route } = useNavigationStore.getState();
    expect(route!.length).toBeGreaterThan(30);
    let now = 0;
    for (const [x, z] of route!.points) {
      stand(x, z);
      now += 200;
      await act(async () => navigator.look(now, spot.value, "walk"));
      await wait(450);
    }
    expect(row!.status).toBe("COMPLETED");
  });
});

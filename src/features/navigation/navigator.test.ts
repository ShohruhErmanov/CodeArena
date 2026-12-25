import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Transport } from "./graph/graph";
import { COOLDOWN, Navigator } from "./navigator";
import { planRoute } from "./route/planner";
import { useNavigationStore } from "./store";
import { live } from "./live";

const initial = useNavigationStore.getState();
const state = useNavigationStore.getState;
const go = (x: number, z: number) => state().setWaypoint({ x, y: 0, z, place: { kind: "point" } });
const spot = (x: number, z: number, yaw = Math.PI / 2) => ({ x, z, yaw });

let plan: ReturnType<typeof vi.fn<typeof planRoute>>;
let navigator: Navigator;
let now: number;
let said: string[];
const look = (x: number, z: number, transport: Transport, ms = 200, yaw?: number) => navigator.look((now += ms), spot(x, z, yaw), transport);

beforeEach(() => {
  useNavigationStore.setState(initial, true);
  plan = vi.fn(planRoute);
  navigator = new Navigator(plan);
  now = 0;
  said = [];
  return useNavigationStore.subscribe((s, p) => {
    if (s.announcement && s.announcement !== p.announcement) said.push(s.announcement.step ?? s.announcement.kind);
  });
});

describe("navigator", () => {
  it("does nothing without a destination, and plans once for a new one", () => {
    look(60, 0, "car");
    expect(plan).not.toHaveBeenCalled();
    go(402, -325);
    for (let i = 0; i < 10; i += 1) look(60, 0, "car");
    expect(plan).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ status: "active", transport: "car", next: { kind: "roundabout", exit: 2 } });
  });

  it("drives to the end without planning again, says every turn at most twice, and arrives", () => {
    go(402, -325);
    look(60, 0, "car");
    const { points, along, length } = state().route!;
    for (let s = 0, i = 1; s <= length && state().status === "active"; s += 3) {
      while (i < points.length - 1 && along[i]! < s) i += 1;
      const t = (s - along[i - 1]!) / (along[i]! - along[i - 1]! || 1);
      look(points[i - 1]![0] + (points[i]![0] - points[i - 1]![0]) * t, points[i - 1]![1] + (points[i]![1] - points[i - 1]![1]) * t, "car");
    }
    expect(plan).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ status: "arrived", waypoint: null, route: null });
    expect(said).toEqual(["roundabout", "roundabout", "left", "left", "arrived"]);
    look(402, -325, "car", 10_000);
    expect(state().status).toBe("idle");
  });

  it("plans again after leaving the route, but not at every step", () => {
    go(402, -325);
    look(60, 0, "car");
    look(100, 0, "car");
    expect(live.along).toBeCloseTo(40, 0);
    // A lane beside the middle is still the road.
    look(110, 4, "car", COOLDOWN);
    expect(plan).toHaveBeenCalledTimes(1);
    look(120, 30, "car", 300);
    expect(plan).toHaveBeenCalledTimes(2);
    for (let i = 1; i < 10; i += 1) look(120 + i * 4, 30 + i * 4, "car", 200);
    expect(plan).toHaveBeenCalledTimes(2);
    expect(said).toContain("rerouted");
  });

  it("plans again when the player goes the wrong way, and at once after a respawn", () => {
    go(402, -325);
    look(60, 0, "car");
    look(110, 0, "car", COOLDOWN);
    look(60, 0, "car", COOLDOWN, -Math.PI / 2);
    expect(plan).toHaveBeenCalledTimes(2);
    expect(state().next?.kind).toBe("turn-around");
    look(-200, -290, "car", 200);
    expect(plan).toHaveBeenCalledTimes(3);
  });

  it("keeps the destination when the player gets in and out of a car, with a route for each", () => {
    go(402, -325);
    look(60, 6, "walk");
    const onFoot = state().route!;
    look(60, 6, "car");
    expect(state().route).not.toBe(onFoot);
    expect(state().route?.transport).toBe("car");
    look(60, 6, "walk");
    expect(state()).toMatchObject({ status: "active", transport: "walk", waypoint: { x: 402 } });
  });

  it("leaves the last part of the way to a park to be walked", () => {
    go(-300, 150);
    look(-190, 120, "car");
    const [x, z] = state().route!.end;
    look(x, z, "car", COOLDOWN);
    expect(state()).toMatchObject({ status: "park", route: null });
    expect(state().remaining).toBeGreaterThan(50);
    look(x + 2, z, "car", COOLDOWN);
    expect(plan).toHaveBeenCalledTimes(1);
    look(x + 2, z, "walk");
    expect(state().route?.transport).toBe("walk");
  });

  it("replaces the old destination, ends when it is cleared, and explains why there is no way", () => {
    go(402, -325);
    look(60, 0, "car");
    go(42, 414);
    expect(state().route).toBeNull();
    look(60, 0, "car");
    expect(state().route!.end[1]).toBeGreaterThan(380);
    state().clear();
    look(60, 0, "car");
    expect(state()).toMatchObject({ status: "idle", route: null, waypoint: null });
    go(900, 900);
    for (let i = 0; i < 5; i += 1) look(60, 0, "car", COOLDOWN);
    expect(state()).toMatchObject({ status: "failed", failure: "no-ground" });
    expect(plan).toHaveBeenCalledTimes(3);
  });

  it("waits for the 3D city when there is none, and starts with it", () => {
    go(60, 232);
    navigator.look((now += 200), null, "walk");
    expect(state()).toMatchObject({ status: "failed", failure: "no-player" });
    look(0, 23, "walk");
    expect(state().status).toBe("active");
  });

  it("survives a destination that changes many times", () => {
    for (let i = 0; i < 40; i += 1) {
      go(((i * 97) % 900) - 440, ((i * 53) % 860) - 430);
      look((i * 31) % 140, 5, i % 3 ? "walk" : "car");
      expect(["active", "failed"]).toContain(state().status);
    }
  });
});

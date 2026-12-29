import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { computeFollowCamera } from "@/features/character/camera/followCamera";
import { resolveCircle } from "@/features/character/physics/collision";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { openLayout } from "@/features/world/openworld/layout";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { interact } from "./interact";
import { FADE_MS, LOAD_TIMEOUT_MS, useInteriorStore } from "./interiorStore";
import { planOf } from "./homes";
import { NO_HOMES, useOwnedHomes, type HomeItem } from "./ownedHomes";
import { hasInterior, INTERIORS, isHome } from "./plans";
import { furnished } from "./plans/furnished";
import { FLOOR_Y, interiorWorld, isInRoom, roomSolids, toWorld, worldOf } from "./room";
import { SCREENS } from "./screens";
import { HOME_SITES } from "./sites";
import { INTERIOR_SPOTS } from "./spots";
import { computersIn } from "./computers/computers";
import type { HomeId } from "./types";

const RADIUS = 0.35;
const STEP = 0.2;

/** Everything that can be bought, as two owners would have it: the first and the second choice for each place (codes: tests/career-config.test.ts). */
const ALL: readonly HomeItem[][] = [
  [["workstation", "computer"], ["second-monitor", "monitor"], ["ergonomic-chair", "chair"], ["reading-chair", "seat"], ["round-rug", "rug"], ["monstera", "plant"], ["floor-lamp", "lamp"], ["framed-print", "wall"], ["coffee-machine", "kitchen"], ["aquarium", "display"]],
  [["loveseat", "seat"], ["woven-rug", "rug"], ["olive-tree", "plant"], ["arc-lamp", "lamp"], ["wood-relief", "wall"], ["telescope", "display"]],
].map((list) => list.map(([code, slot]) => ({ code, slot }) as HomeItem));
const homes = Object.values(INTERIORS).filter((plan) => isHome(plan.id)) as (typeof INTERIORS)[HomeId][];
const ROOMS = [
  ...Object.values(INTERIORS).map((plan) => ({ name: plan.id as string, plan })),
  ...homes.flatMap((home) => ALL.map((items, i) => ({ name: `${home.id}, furnished ${i + 1}`, plan: furnished(home, items) }))),
];

describe.each(ROOMS)("the room of $name", ({ plan }) => {
  const [hw, hd] = [plan.width / 2, plan.depth / 2];
  const world = worldOf(plan);
  const solids = roomSolids(plan);
  const free = (x: number, z: number) => {
    const [wx, wz] = toWorld(plan, x, z);
    const r = resolveCircle(world, wx, wz, RADIUS, FLOOR_Y, 0.35);
    return Math.hypot(r.x - wx, r.z - wz) < 1e-6;
  };
  const key = (i: number, j: number) => `${i}:${j}`;
  const reached = (() => {
    const start: [number, number] = [Math.round(plan.entry.x / STEP), Math.round(plan.entry.z / STEP)];
    const seen = new Set([key(...start)]);
    const queue = [start];
    for (let at = queue.pop(); at; at = queue.pop()) {
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const next: [number, number] = [at[0] + di, at[1] + dj];
        if (seen.has(key(...next)) || !free(next[0] * STEP, next[1] * STEP)) continue;
        seen.add(key(...next));
        queue.push(next);
      }
    }
    return [...seen].map((k) => k.split(":").map((n) => Number(n) * STEP) as [number, number]);
  })();
  const near = (x: number, z: number, distance: number) => reached.some(([a, b]) => Math.hypot(a - x, b - z) <= distance);

  it("lets nobody walk or fall out", () => {
    for (const [x, z] of reached) {
      expect(Math.abs(x)).toBeLessThan(hw);
      expect(Math.abs(z)).toBeLessThan(hd);
    }
    const [x, z] = toWorld(plan, 0, 0);
    for (const [dx, dz] of [[hw, 0], [-hw, 0], [0, hd], [0, -hd]] as const) {
      const r = resolveCircle(world, x + dx, z + dz, RADIUS, FLOOR_Y, 0.35);
      expect(isInRoom(plan.id, r.x, r.z)).toBe(true);
    }
  });

  it("starts on free floor and leads to the exit, the practice desk and every seat", () => {
    expect(free(plan.entry.x, plan.entry.z)).toBe(true);
    for (const spot of plan.spots) expect(near(spot.x, spot.z, 0.5), spot.id).toBe(true);
    for (const p of plan.furniture.filter((p) => !p.y && /chair|sofa|couch|shelves|fridge|cart|printer/.test(p.piece))) expect(near(p.x, p.z, 1.7), `${p.piece} ${p.x} ${p.z}`).toBe(true);
  });

  it("has a picture for every screen, laptop and rack", () => {
    const { tiles } = SCREENS[plan.id];
    for (const tile of [...plan.screens.map((s) => s.tile), ...plan.laptopTiles, ...(plan.racks.length ? ["rack"] : [])]) expect(tiles[tile], tile).toBeDefined();
  });

  it("leaves most of the floor open", () => {
    const share = (reached.length * STEP * STEP) / (plan.width * plan.depth);
    expect(share).toBeGreaterThan(0.35);
  });

  it("keeps furniture inside the walls and out of each other", () => {
    const boxes = solids.map((s) => ({ id: s.id, ...("rect" in s ? s.rect : { minX: s.x - s.radius, maxX: s.x + s.radius, minZ: s.z - s.radius, maxZ: s.z + s.radius }) }));
    for (const b of boxes) {
      expect(b.minX, b.id).toBeGreaterThanOrEqual(-hw - 0.06);
      expect(b.maxX, b.id).toBeLessThanOrEqual(hw + 0.06);
      expect(b.minZ, b.id).toBeGreaterThanOrEqual(-hd - 0.06);
      expect(b.maxZ, b.id).toBeLessThanOrEqual(hd + 0.06);
    }
    // A chair belongs under its desk, and the table stands in the crook of the corner sofa.
    const furniture = boxes.filter((b) => !/slab|chair|couch-corner/.test(b.id));
    const clashes = furniture.flatMap((a, i) =>
      furniture.slice(i + 1).filter((b) => Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > 0.08 && Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > 0.08).map((b) => `${a.id} / ${b.id}`),
    );
    expect(clashes).toEqual([]);
  });

  it("keeps the camera inside the room from everywhere, at every angle", () => {
    for (const [x, z] of reached.filter((_, i) => i % 9 === 0)) {
      const [wx, wz] = toWorld(plan, x, z);
      for (let yaw = 0; yaw < Math.PI * 2; yaw += 0.5) {
        for (const pitch of [-0.1, 0.3, 1]) {
          const { position } = computeFollowCamera([wx, FLOOR_Y, wz], yaw, pitch, 9, world);
          expect(isInRoom(plan.id, position[0], position[2])).toBe(true);
          expect(position[1]).toBeLessThan(FLOOR_Y + plan.height);
          expect(position[1]).toBeGreaterThan(FLOOR_Y);
        }
      }
    }
  });
});

describe("the two offices", () => {
  it("share neither a layout nor a palette", () => {
    const [node, express] = [INTERIORS["nodejs-building"], INTERIORS["expressjs-building"]];
    expect([node.width, node.depth, node.height]).not.toEqual([express.width, express.depth, express.height]);
    const pieces = (p: typeof node) => new Set(p.furniture.map((f) => f.piece));
    const own = (a: typeof node, b: typeof node) => [...pieces(a)].filter((p) => !pieces(b).has(p)).length;
    expect(own(node, express)).toBeGreaterThanOrEqual(8);
    expect(own(express, node)).toBeGreaterThanOrEqual(12);
    expect(node.walls.floor).not.toBe(express.walls.floor);
  });

  it("belong to the two existing Backend buildings only, and the other rooms are homes", () => {
    const rooms = ["expressjs-building", "improved-apartment", "luxury-home", "nodejs-building", "premium-apartment", "starter-home"];
    expect(Object.keys(INTERIORS).sort()).toEqual(rooms);
    expect([...LOCATIONS_BY_ID.keys()].filter(hasInterior).sort()).toEqual(rooms);
  });
});

describe.each(Object.keys(HOME_SITES) as HomeId[])("the house of %s", (id) => {
  const { block: blockId, center, size } = HOME_SITES[id];
  const block = openLayout().blocks.find((b) => b.id === blockId)!;

  it("stands where a house of the open world stands, and the room fits into it", () => {
    expect(INTERIORS[id].width).toBeLessThanOrEqual(size[0]);
    expect(INTERIORS[id].depth).toBeLessThanOrEqual(size[1]);
    expect(block.yaw).toBeCloseTo(0, 5);
    expect(center[0]).toBeCloseTo(block.x, 1);
    expect(center[1]).toBeCloseTo(block.z, 1);
    expect(size[0]).toBeCloseTo(block.width, 1);
    expect(size[1]).toBeCloseTo(block.depth, 1);
  });

  it("is entered from the pavement in front of the house", () => {
    const { point } = LOCATIONS_BY_ID.get(id)!;
    expect(point[1]).toBeGreaterThan(block.z + block.depth / 2 + 0.5);
    expect(Math.abs(point[0] - block.x)).toBeLessThan(1);
  });
});

describe("a home and its owner", () => {
  afterEach(() => {
    useOwnedHomes.setState(NO_HOMES);
    useInteriorStore.setState({ insideId: null, phase: "idle", targetId: null, failed: false });
    useInteractionStore.getState().close();
  });

  it("shows furniture only where they live, as the same room until something changes", () => {
    useOwnedHomes.setState({ owned: ["starter-home", "luxury-home"], current: "luxury-home", items: ALL[0]! });
    expect(planOf("starter-home")).toBe(INTERIORS["starter-home"]);
    const lived = planOf("luxury-home");
    expect(lived.furniture.map((p) => p.piece)).toEqual(expect.arrayContaining(ALL[0]!.map((i) => i.code)));
    expect(lived.furniture.some((p) => p.piece === "computer" || p.piece === "home-chair")).toBe(false);
    // The server's answer comes again: nothing is built anew.
    useOwnedHomes.setState({ items: [...ALL[0]!] });
    expect(planOf("luxury-home")).toBe(lived);
    expect(interiorWorld("luxury-home")).toBe(worldOf(lived));
    useOwnedHomes.setState({ items: [] });
    expect(planOf("luxury-home")).toBe(INTERIORS["luxury-home"]);
  });

  it("leaves out what this version of the city does not know", () => {
    expect(furnished(INTERIORS["starter-home"], [{ code: "robot", slot: "seat" }])).toBe(INTERIORS["starter-home"]);
  });

  it("opens the offer at a door that is not theirs, and lets nobody use the computer there", () => {
    interact("premium-apartment");
    expect([useInteriorStore.getState().phase, useInteractionStore.getState().openId]).toEqual(["idle", "premium-apartment"]);
    expect(computersIn("premium-apartment")).toEqual([]);
    expect(computersIn("starter-home")).toHaveLength(1);
    useInteractionStore.getState().close();
    useOwnedHomes.setState({ owned: ["starter-home", "premium-apartment"] });
    interact("premium-apartment");
    expect(useInteriorStore.getState().phase).toBe("closing");
    expect(computersIn("premium-apartment")).toHaveLength(1);
  });
});

describe("going in and out", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useInteriorStore.setState({ insideId: null, phase: "idle", targetId: null, failed: false });
    useInteractionStore.getState().close();
    setInputEnabled(true);
  });
  afterEach(() => vi.useRealTimers());
  const state = () => useInteriorStore.getState();
  const goThrough = () => {
    vi.advanceTimersByTime(FADE_MS);
    state().ready();
    vi.advanceTimersByTime(FADE_MS);
  };
  const exit = INTERIOR_SPOTS["nodejs-building"].find((s) => s.kind === "exit")!;

  it("enters with E, stops the player meanwhile, and leaves at the exit, again and again", () => {
    for (let i = 0; i < 5; i++) {
      interact("nodejs-building");
      expect([state().phase, inputStore.getState().enabled]).toEqual(["closing", false]);
      interact("nodejs-building"); // a second E changes nothing
      goThrough();
      expect([state().insideId, state().phase, inputStore.getState().enabled]).toEqual(["nodejs-building", "idle", true]);
      interact(exit.id);
      goThrough();
      expect([state().insideId, state().phase, inputStore.getState().enabled]).toEqual([null, "idle", true]);
    }
  });

  it("opens the panel of a building without an office", () => {
    interact("developer-tower");
    expect([state().phase, useInteractionStore.getState().openId]).toEqual(["idle", "developer-tower"]);
  });

  it("puts the player back outside when a room does not load, and offers the practice there", () => {
    interact("expressjs-building");
    vi.advanceTimersByTime(FADE_MS + LOAD_TIMEOUT_MS + FADE_MS);
    expect([state().insideId, state().phase, state().failed, inputStore.getState().enabled]).toEqual([null, "idle", true, true]);
    interact("expressjs-building");
    expect(useInteractionStore.getState().openId).toBe("expressjs-building");
  });

  it("is outside at once after fast travel", () => {
    interact("nodejs-building");
    goThrough();
    state().reset();
    expect([state().insideId, state().phase, inputStore.getState().enabled]).toEqual([null, "idle", true]);
  });
});

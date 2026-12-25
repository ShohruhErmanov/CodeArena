import { beforeEach, describe, expect, it } from "vitest";
import { createCharacterState, stepCharacter } from "@/features/character/controllers/characterController";
import { groundHeightAt, raycastColliders, resolveCircle } from "@/features/character/physics/collision";
import type { CharacterRuntime } from "@/features/character/runtime";
import { requestInteract } from "@/features/character/input/inputStore";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { findNearestInteractable } from "@/features/locations/interactions/proximity";
import { useSessionStore } from "@/features/session/sessionStore";
import { BUILDINGS } from "@/features/world/config/buildings";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { MODELS } from "@/features/world/people/look";
import { interiors } from "@/i18n/messages/interiors";
import { MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { ARCHETYPES } from "./data/archetypes";
import { COMPANY_INTERIORS, STREAM_IN, STREAM_OUT } from "./data/companies";
import { useInteriorStore } from "./store";
import { createSwing, isShut, OPEN_ANGLE, PASSABLE, stepSwing } from "./systems/doors";
import { activateStation, createInteriorLoop, cupReady, leaveAtOnce, requestLiftFloor, runInteriorFrame } from "./systems/interiorLoop";
import { cutRect, floorAtHeight, planInterior, roomAt } from "./systems/interiorPlan";
import { carryRider, controllerConfig, getSession, isInside, playerWorld, requestEntry, setPendingEntry, setSession, stationById, stationsFor } from "./systems/interiorState";

const DT = 1 / 60;
const HQ = BUILDINGS.find((b) => b.id === "company-hq")!.center;
const city = buildCollisionWorld(12);
const company = COMPANY_INTERIORS[0]!;
const { layout } = company;

let runtime: CharacterRuntime;
let loop: ReturnType<typeof createInteriorLoop>;

const local = () => ({ x: runtime.character.x - HQ[0], z: runtime.character.z - HQ[1], y: runtime.character.y });

/** One frame as the scene runs it: the interior first, then the character. */
function frame(input: { x: number; y: number; sprint?: boolean } = { x: 0, y: 0 }, yaw = 0): void {
  runInteriorFrame(loop, runtime, null, DT);
  const { phase } = useInteriorStore.getState();
  if (phase === "entering" || phase === "leaving") return;
  carryRider(runtime.character);
  stepCharacter(runtime.character, { sprint: false, ...input, jumpPressed: false }, yaw, DT, playerWorld(city), controllerConfig());
}
const run = (seconds: number) => {
  for (let i = 0; i < seconds / DT; i += 1) frame();
};

/** Walks in straight lines through points of the building; fails when something is in the way. */
function walk(points: ReadonlyArray<readonly [number, number]>, sprint = false): void {
  for (const [tx, tz] of points) {
    let left = 12 / DT;
    for (;;) {
      const { x, z } = local();
      const dx = tx - x;
      const dz = tz - z;
      if (Math.hypot(dx, dz) < 0.12) break;
      if ((left -= 1) < 0) throw new Error(`stuck at ${x.toFixed(2)}, ${z.toFixed(2)} (y ${local().y.toFixed(2)}) on the way to ${tx}, ${tz}`);
      const d = Math.max(0.3, Math.hypot(dx, dz)); // slows down close to the point
      frame({ x: dx / d, y: -dz / d, sprint });
    }
  }
}

function enter(): void {
  frame(); // streams the rooms in
  useInteriorStore.getState().set({ load: "ready" });
  expect(requestEntry("company-hq")).toBe(true);
  for (let i = 0; i < 15 / DT && useInteriorStore.getState().phase !== "inside"; i += 1) frame();
  expect(useInteriorStore.getState().phase).toBe("inside");
}

const use = (kind: string) => {
  const station = stationsFor(runtime.character).find((s) => s.kind === kind && Math.hypot(s.point[0] - runtime.character.x, s.point[1] - runtime.character.z) <= s.radius);
  if (!station) throw new Error(`no ${kind} within reach at ${JSON.stringify(local())}`);
  activateStation(station.id, runtime);
  return station;
};

beforeEach(() => {
  setSession(null);
  setPendingEntry(null);
  useInteriorStore.setState({ phase: "outside", companyId: null, load: "none", attempt: 0, floorId: null, roomId: null, lift: null, notice: null });
  useInteractionStore.setState({ nearbyId: null, openId: null });
  useSessionStore.setState({ status: "anonymous", user: null });
  loop = createInteriorLoop();
  runtime = { character: createCharacterState(HQ[0], HQ[1] + 10.5, Math.PI, city), cameraYaw: 0, cameraPitch: 0.3, cameraDistance: 6, cameraCanvas: null, clip: "Idle" };
});

describe("registry", () => {
  it("maps every interior to a building, models and an archetype", () => {
    expect(new Set(COMPANY_INTERIORS.map((c) => c.id)).size).toBe(COMPANY_INTERIORS.length);
    for (const c of COMPANY_INTERIORS) {
      expect(BUILDINGS.some((b) => b.id === c.id), c.id).toBe(true);
      expect(c.layout.buildingId).toBe(c.id);
      expect(MODEL_ASSETS[c.model]).toBeDefined();
      expect(ARCHETYPES[c.archetype]).toBeDefined();
    }
    expect(STREAM_OUT).toBeGreaterThan(STREAM_IN);
  });

  it("has unique ids, and only refers to floors, walls and staff that exist", () => {
    for (const things of [[...layout.items, ...layout.staff, ...layout.doors], [...layout.interactions, ...layout.doors], layout.rooms, layout.floors, layout.walls]) {
      const ids = things.map((x) => x.id);
      expect(new Set(ids).size, ids.join()).toBe(ids.length);
    }
    const floors = new Set(layout.floors.map((f) => f.id));
    for (const x of [...layout.items, ...layout.staff, ...layout.interactions, ...layout.rooms]) expect(floors.has(x.floor), x.id).toBe(true);
    for (const door of layout.doors) expect(layout.walls.some((w) => w.id === door.wall && w.floor), door.id).toBe(true);
    for (const o of layout.interactions) if (o.staff) expect(layout.staff.some((s) => s.id === o.staff), o.id).toBe(true);
    for (const s of layout.staff) expect(MODELS.some((m) => m.model === s.model), s.id).toBe(true);
  });

  it("names every floor, room and role in the interface", () => {
    for (const f of layout.floors) expect(interiors.en.floors).toHaveProperty(f.id);
    for (const r of layout.rooms) expect(interiors.en.rooms).toHaveProperty(r.id);
    for (const s of layout.staff) expect(interiors.en.roles).toHaveProperty(s.role);
    for (const o of layout.interactions) expect(interiors.en.actions).toHaveProperty(o.kind);
  });
});

describe("plan", () => {
  it("cuts holes out of floors without losing or doubling area", () => {
    const parts = cutRect([0, 0, 10, 10], [[2, 2, 4, 5], [6, -1, 7, 3]]);
    const area = parts.reduce((sum, [a, b, c, d]) => sum + (c - a) * (d - b), 0);
    expect(area).toBeCloseTo(100 - 6 - 3);
  });

  it("knows the storey and the room by position", () => {
    expect(floorAtHeight(layout, 0.36).id).toBe("lobby");
    expect(floorAtHeight(layout, 3).id).toBe("lobby");
    expect(floorAtHeight(layout, 4.2).id).toBe("workspace");
    expect(floorAtHeight(layout, 9.16).id).toBe("executive");
    expect(roomAt(layout, "lobby", 0, 2)?.id).toBe("reception");
  });

  it("lets nobody stand in furniture where something can be used, and nobody through walls", () => {
    const plan = planInterior(company, HQ);
    for (const o of layout.interactions) {
      const { y } = layout.floors.find((f) => f.id === o.floor)!;
      const x = o.at[0] + HQ[0];
      const z = o.at[1] + HQ[1];
      const at = resolveCircle(plan.world, x, z, 0.24, y, 0.4);
      expect(Math.hypot(at.x - x, at.z - z), o.id).toBeLessThan(o.radius * 0.6);
    }
    // From the middle of each storey every way out ends at the outer walls.
    for (const { y } of layout.floors) {
      for (let a = 0; a < 16; a += 1) {
        const d = raycastColliders(plan.world, [HQ[0], y + 1.6, HQ[1]], [Math.cos(a / 2.55), 0, Math.sin(a / 2.55)], 30);
        expect(d).toBeLessThan(11);
      }
    }
  });
});

describe("doors", () => {
  it("swings open without overshooting and falls shut, at any frame rate", () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
      const s = createSwing();
      s.target = 1;
      let peak = 0;
      for (let t = 0; t < 2; t += dt) {
        stepSwing(s, dt);
        peak = Math.max(peak, s.amount);
      }
      expect(peak).toBeLessThanOrEqual(1.0001);
      expect(s.amount).toBeGreaterThan(0.99);
      s.target = 0;
      for (let t = 0; t < 5; t += dt) stepSwing(s, dt);
      expect(isShut(s)).toBe(true);
    }
    expect(OPEN_ANGLE).toBeCloseTo(Math.PI / 2);
  });

  it("blocks while shut and opens away from whoever pushes, from both sides", () => {
    enter();
    const s = getSession()!;
    for (const door of s.doors) {
      const [mx, mz] = door.plan.middle;
      for (const side of [1, -1]) {
        door.swing.amount = door.swing.velocity = door.swing.target = 0;
        door.step(DT, null);
        const x = mx + (door.plan.alongX ? 0 : side * 0.6);
        const z = mz + (door.plan.alongX ? side * 0.6 : 0);
        const shut = resolveCircle(s.plan.world, mx + HQ[0], mz + HQ[1], 0.24, door.plan.floor.y, 0.4);
        expect(shut.collided, door.plan.spec.id).toBe(true);
        door.push(x, z);
        for (let i = 0; i < 120; i += 1) door.step(DT, { x, z });
        expect(Math.abs(door.swing.amount)).toBeGreaterThan(PASSABLE);
        const free = [door.plan.hinge[0] + Math.cos(door.yaw) * 0.96, door.plan.hinge[1] - Math.sin(door.yaw) * 0.96] as const;
        const beyond = door.plan.alongX ? free[1] - mz : free[0] - mx;
        expect(Math.sign(beyond), `${door.plan.spec.id} from ${side}`).toBe(-side);
        const open = resolveCircle(s.plan.world, mx + HQ[0], mz + HQ[1], 0.24, door.plan.floor.y, 0.4);
        expect(Math.hypot(open.x - mx - HQ[0], open.z - mz - HQ[1])).toBeLessThan(0.05);
      }
    }
  });
});

describe("entrance", () => {
  it("goes in: the leaf turns first, the body never passes a shut door, and the player stands in the reception", () => {
    frame();
    expect(useInteriorStore.getState()).toMatchObject({ companyId: "company-hq", load: "loading" });
    useInteriorStore.getState().set({ load: "ready" });
    requestEntry("company-hq");
    let last = local();
    for (let i = 0; i < 15 / DT && !isInside(); i += 1) {
      frame();
      const now = local();
      expect(Math.hypot(now.x - last.x, now.z - last.z)).toBeLessThan(0.06); // walks, never jumps
      if (Math.abs(now.z - layout.entrance.z) < 0.3) expect(Math.abs(getSession()!.entrance.east.amount)).toBeGreaterThan(0.6);
      last = now;
    }
    expect(isInside()).toBe(true);
    expect(local().y).toBeCloseTo(layout.floors[0]!.y, 1);
    expect(runtime.vehiclePose ?? null).toBeNull();
    run(5);
    expect(isShut(getSession()!.entrance.east)).toBe(true);
    expect(useInteriorStore.getState()).toMatchObject({ floorId: "lobby", roomId: "reception" });
  });

  it("waits for the rooms, then goes in", () => {
    frame();
    expect(requestEntry("company-hq")).toBe(true);
    expect(useInteriorStore.getState().notice?.id).toBe("loading");
    run(1);
    expect(useInteriorStore.getState().phase).toBe("outside");
    useInteriorStore.getState().set({ load: "ready" });
    frame();
    expect(useInteriorStore.getState().phase).toBe("entering");
    // A second press changes nothing.
    const passage = getSession()!.passage;
    requestEntry("company-hq");
    requestInteract();
    frame();
    expect(getSession()!.passage).toBe(passage);
  });

  it("opens the information panel instead when the rooms cannot be loaded, and tries again on request", () => {
    frame();
    useInteriorStore.getState().set({ load: "error" });
    expect(requestEntry("company-hq")).toBe(false);
    useInteriorStore.getState().retry();
    expect(useInteriorStore.getState()).toMatchObject({ load: "loading", attempt: 1 });
    // Another building with rooms, but those are not loaded; and one without any.
    expect(requestEntry("developer-tower")).toBe(false);
    expect(requestEntry("frontend-lesson-1")).toBe(false);
  });

  it("goes out to the pavement in front of the door, free to walk in the city", () => {
    enter();
    walk([[0.3, 5]]);
    use("exit");
    for (let i = 0; i < 15 / DT && useInteriorStore.getState().phase !== "outside"; i += 1) frame();
    const at = local();
    expect(useInteriorStore.getState()).toMatchObject({ phase: "outside", floorId: null });
    expect(at.z).toBeGreaterThan(8.5);
    expect(resolveCircle(city, runtime.character.x, runtime.character.z, 0.35, at.y, 0.4).collided).toBe(false);
    const before = runtime.character.z;
    for (let i = 0; i < 60; i += 1) frame({ x: 0, y: -1 });
    expect(runtime.character.z).toBeGreaterThan(before + 1);
    expect(playerWorld(city)).toBe(city);
  });

  it("puts the visitor on the street when the rooms are lost, and releases them far away", () => {
    enter();
    useInteriorStore.getState().set({ load: "error" });
    frame();
    expect(useInteriorStore.getState()).toMatchObject({ phase: "outside", notice: { id: "unavailable" } });
    expect(resolveCircle(city, runtime.character.x, runtime.character.z, 0.35, 0, 0.4).collided).toBe(false);
    leaveAtOnce(runtime); // harmless outside
    Object.assign(runtime.character, { x: 20, z: 23 });
    frame();
    expect(getSession()).not.toBeNull(); // still near enough to be kept
    Object.assign(runtime.character, { x: -60, z: -20 });
    frame();
    expect(useInteriorStore.getState()).toMatchObject({ companyId: "learning-academy", load: "loading" }); // the next building takes over
    Object.assign(runtime.character, { x: -130, z: 0 });
    frame();
    expect(getSession()).toBeNull();
    expect(useInteriorStore.getState()).toMatchObject({ companyId: null, load: "none" });
  });
});

describe("inside", () => {
  it("climbs the stairs to both upper floors and comes down again", () => {
    enter();
    const up = [[-3.2, -0.9], [-6.1, -0.9], [-6.1, -5.9], [-4.7, -5.9], [-4.7, -0.9]] as const;
    walk(up);
    expect(local().y).toBeCloseTo(4.2, 1);
    expect(useInteriorStore.getState().floorId).toBe("workspace");
    walk([[-6, -1.15], ...up.slice(2)], true);
    expect(local().y).toBeCloseTo(9.16, 1);
    expect(useInteriorStore.getState().floorId).toBe("executive");
    walk([[-4.7, -5.9], [-6.1, -5.9], [-6, -1.15]]);
    expect(local().y).toBeCloseTo(4.2, 1);
    walk([[-4.7, -0.9], [-4.7, -5.9], [-6.1, -5.9], [-6.1, -0.9]]);
    expect(local().y).toBeCloseTo(0.36, 1);
  });

  it("rides the lift: call, get in, choose, travel with the cab, get out", () => {
    enter();
    walk([[-2.84, -1.2], [-2.84, -3.9]]);
    use("lift-call");
    run(1.5);
    walk([[-2.84, -5.6]]);
    use("lift-cab");
    expect(useInteractionStore.getState().openId).toBe("company-hq:cab-lobby");
    useInteractionStore.getState().close();
    expect(requestLiftFloor("executive")).toBe(true);
    let last = local().y;
    let travelled = 0;
    for (let i = 0; i < 20 / DT && getSession()!.lift!.floor.id !== "executive"; i += 1) {
      frame();
      const { y } = local();
      expect(Math.abs(y - last)).toBeLessThan(0.05); // a ride, not a jump
      if (getSession()!.lift!.phase === "moving") {
        expect(y).toBeCloseTo(getSession()!.lift!.y, 1);
        expect(stationsFor(runtime.character)).toHaveLength(0);
        expect(requestLiftFloor("lobby")).toBe(false);
        travelled += 1;
      }
      last = y;
    }
    expect(travelled).toBeGreaterThan(120);
    run(1.5);
    walk([[-2.84, -3.6]]);
    expect(local().y).toBeCloseTo(9.16, 1);
    expect(requestLiftFloor("nowhere")).toBe(false);
  });

  it("carries the rider of the fast tower lift to the top, even at ten frames a second", () => {
    const tower = COMPANY_INTERIORS.find((c) => c.id === "developer-tower")!;
    const origin = BUILDINGS.find((b) => b.id === "developer-tower")!.center;
    const lift = tower.layout.lift!;
    const top = tower.layout.floors.at(-1)!;
    Object.assign(runtime.character, { x: origin[0], z: origin[1] + 12 });
    frame();
    useInteriorStore.getState().set({ load: "ready" });
    expect(requestEntry("developer-tower")).toBe(true);
    for (let i = 0; i < 15 / DT && useInteriorStore.getState().phase !== "inside"; i += 1) frame();
    const s = getSession()!;
    expect(s.plan.company.id).toBe("developer-tower");
    // Stand in the cab with the doors shut, then go up in frames of 0.1 s, as on a slow phone.
    Object.assign(runtime.character, { x: origin[0] + lift.center[0], z: origin[1] + lift.center[1], y: tower.layout.floors[0]!.y, vy: 0, grounded: true });
    expect(requestLiftFloor(top.id)).toBe(true);
    const slow = 0.1;
    for (let i = 0; i < 40 / slow && !(s.lift!.floor === top && s.lift!.phase !== "moving" && s.lift!.phase !== "closing"); i += 1) {
      runInteriorFrame(loop, runtime, null, slow);
      carryRider(runtime.character);
      for (let k = 0; k < slow / DT; k += 1) stepCharacter(runtime.character, { x: 0, y: 0, sprint: false, jumpPressed: false }, 0, DT, playerWorld(city), controllerConfig());
      expect(runtime.character.y).toBeGreaterThan(tower.layout.floors[0]!.y - 0.05); // never into the pit below the lobby
    }
    expect(s.lift!.floor).toBe(top);
    expect(runtime.character.y).toBeCloseTo(top.y, 1);
  });

  it("keeps the shaft shut where the cab is not", () => {
    enter();
    const { world } = getSession()!.plan;
    const at = [layout.lift!.center[0] + HQ[0], layout.lift!.frontZ + HQ[1]] as const;
    expect(resolveCircle(world, at[0], at[1], 0.24, 4.2, 0.4).collided).toBe(true);
    expect(resolveCircle(world, at[0], at[1], 0.24, 9.16, 0.4).collided).toBe(true);
  });

  it("reaches every object, desk and room on foot", () => {
    enter();
    const s = getSession()!;
    // Doors stand open for this map; the walls and the furniture do not move.
    for (const door of s.doors) {
      door.push(0, 0);
      for (let i = 0; i < 90; i += 1) door.step(DT, { x: door.plan.middle[0], z: door.plan.middle[1] });
    }
    const cell = 0.1;
    const starts: Record<string, readonly [number, number]> = { lobby: layout.entrance.inside, workspace: [-4.7, -0.9], executive: [-4.7, -0.9] };
    for (const floor of layout.floors) {
      const seen = new Set<string>();
      const [sx, sz] = starts[floor.id]!;
      const open: [number, number][] = [[Math.round(sx / cell), Math.round(sz / cell)]];
      while (open.length > 0) {
        const [i, j] = open.pop()!;
        const key = `${i},${j}`;
        if (seen.has(key)) continue;
        const x = i * cell + HQ[0];
        const z = j * cell + HQ[1];
        if (Math.abs(groundHeightAt(s.plan.world, x, z, floor.y + 0.4) - floor.y) > 0.1) continue;
        if (resolveCircle(s.plan.world, x, z, 0.24, floor.y, 0.4).collided) continue;
        seen.add(key);
        open.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
      }
      const reached = [...seen].map((k) => k.split(",").map((n) => Number(n) * cell) as [number, number]);
      for (const o of layout.interactions.filter((o) => o.floor === floor.id)) {
        expect(reached.some(([x, z]) => Math.hypot(x - o.at[0], z - o.at[1]) < o.radius * 0.8), o.id).toBe(true);
      }
      for (const room of layout.rooms.filter((r) => r.floor === floor.id && r.id !== "street")) {
        expect(reached.filter(([x, z]) => roomAt(layout, floor.id, x, z)?.id === room.id).length * cell * cell, room.id).toBeGreaterThan(1.5);
      }
    }
  });

  it("offers one thing at a time and pauses for panels", () => {
    enter();
    walk([[0, 1]]);
    const near = findNearestInteractable(stationsFor(runtime.character), runtime.character.x, runtime.character.z);
    expect(stationById(near?.id ?? null)?.kind).toBe("reception");
    use("reception");
    expect(useInteractionStore.getState().openId).toBe("company-hq:reception");
  });

  it("asks visitors to sign in at the server room and opens it for developers", () => {
    enter();
    const door = getSession()!.stations.find((s) => s.id === "company-hq:server-room-door")!;
    activateStation(door.id, runtime);
    expect(useInteriorStore.getState().notice?.id).toBe("signIn");
    expect(door.door!.swing.target).toBe(0);
    useSessionStore.setState({ status: "authenticated" });
    activateStation(door.id, runtime);
    expect(door.door!.swing.target).not.toBe(0);
  });

  it("makes a coffee once and clears the cup later", () => {
    enter();
    activateStation("company-hq:coffee", runtime);
    expect(cupReady(getSession()!)).toBe(false);
    run(4.2);
    expect(cupReady(getSession()!)).toBe(true);
    expect(useInteriorStore.getState().notice?.id).toBe("coffeeReady");
    run(21);
    expect(getSession()!.brew).toBeNull();
  });
});

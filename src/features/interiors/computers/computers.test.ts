import { CubicBezierCurve3, PerspectiveCamera, Vector3 } from "three";
import { beforeEach, describe, expect, it } from "vitest";
import { computeFollowCamera } from "@/features/character/camera/followCamera";
import { inputStore, pressKey, setInputEnabled } from "@/features/character/input/inputStore";
import { resolveCircle } from "@/features/character/physics/collision";
import { HEAD_HEIGHT } from "@/features/character/runtime";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { interact } from "../interact";
import { useInteriorStore } from "../interiorStore";
import { INTERIORS } from "../plans";
import { FLOOR_Y, interiorWorld, toWorld } from "../room";
import { SCREENS } from "../screens";
import { COMPUTERS, findComputer, type Computer } from "./computers";
import { useComputerStore } from "./computerStore";
import { flightTime, glide, MARGIN, screenPose, setPath, unwrap, type Viewport } from "./flight";

const RADIUS = 0.35;
const STEP = 0.2;
const DESKTOP: Viewport = { window: { width: 1280, height: 900 }, canvas: { left: 0, top: 56, width: 1280, height: 844 }, fov: 45 };
const PHONE: Viewport = { window: { width: 375, height: 812 }, canvas: { left: 0, top: 56, width: 375, height: 756 }, fov: 45 };
/** The follow camera's yaw for a player who looks from (x, z) at the computer. */
const lookingAt = (c: Computer, x: number, z: number) => Math.atan2(x - c.center[0], z - c.center[2]);

describe.each(Object.values(INTERIORS))("the computers of $id", (plan) => {
  const world = interiorWorld(plan.id);
  const computers = COMPUTERS[plan.id];
  const reached = (() => {
    const [ox, oz] = toWorld(plan, 0, 0);
    const free = (x: number, z: number) => {
      const r = resolveCircle(world, x, z, RADIUS, FLOOR_Y, 0.35);
      return Math.hypot(r.x - x, r.z - z) < 1e-6;
    };
    const start: [number, number] = [Math.round(plan.entry.x / STEP), Math.round(plan.entry.z / STEP)];
    const seen = new Map([[start.join(), start]]);
    const queue = [start];
    for (let at = queue.pop(); at; at = queue.pop()) {
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const next: [number, number] = [at[0] + i, at[1] + j];
        if (seen.has(next.join()) || !free(ox + next[0] * STEP, oz + next[1] * STEP)) continue;
        seen.set(next.join(), next);
        queue.push(next);
      }
    }
    return [...seen.values()].map(([i, j]) => [ox + i * STEP, oz + j * STEP] as const);
  })();
  const placesFor = (c: Computer) => reached.filter(([x, z]) => findComputer(computers, world, x, z, lookingAt(c, x, z), null) === c);

  it("are every monitor and laptop, each with its own id and picture", () => {
    const models = plan.furniture.filter((p) => p.piece === "monitor" || p.piece === "laptop");
    expect(computers).toHaveLength(models.length);
    expect(new Set(computers.map((c) => c.id)).size).toBe(computers.length);
    for (const c of computers) expect(SCREENS[plan.id].tiles[c.tile], c.id).toBeDefined();
  });

  it("can each be walked up to and chosen by looking at it", () => {
    expect(computers.filter((c) => placesFor(c).length === 0).map((c) => `${c.id} ${c.tile}`)).toEqual([]);
  });

  it("are offered only near their seat and from the front", () => {
    for (const [x, z] of reached) {
      const c = findComputer(computers, world, x, z, 0, null);
      if (!c) continue;
      expect(Math.hypot(x - c.seat[0], z - c.seat[1])).toBeLessThanOrEqual(c.radius);
      expect((x - c.center[0]) * c.normal[0] + (z - c.center[2]) * c.normal[2]).toBeGreaterThan(0);
    }
    expect(findComputer(computers, world, ...toWorld(plan, plan.entry.x, plan.entry.z), Math.PI, null)).toBeNull();
  });

  it.each([["desktop", DESKTOP], ["phone", PHONE]] as const)("fill the whole window at the end, square and without an edge (%s)", (_, view) => {
    for (const c of computers) {
      const { position, aim } = screenPose(c, view);
      const camera = new PerspectiveCamera(view.fov, view.canvas.width / view.canvas.height, 0.08, 100);
      camera.position.copy(position);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      expect(position.distanceTo(aim)).toBeGreaterThan(0.12); // well beyond the near plane
      const corner = (sx: number, sy: number) => {
        const p = new Vector3(...c.center).addScaledVector(new Vector3(...c.right), (sx * c.width) / 2).addScaledVector(new Vector3(...c.up), (sy * c.height) / 2).project(camera);
        return [view.canvas.left + ((p.x + 1) / 2) * view.canvas.width, view.canvas.top + ((1 - p.y) / 2) * view.canvas.height] as const;
      };
      const [topLeft, topRight, bottomLeft] = [corner(-1, 1), corner(1, 1), corner(-1, -1)];
      expect(topLeft[0]).toBeLessThan(0);
      expect(topLeft[1]).toBeLessThan(0);
      expect(topRight[0]).toBeGreaterThan(view.window.width);
      expect(bottomLeft[1]).toBeGreaterThan(view.window.height);
      expect(topRight[1]).toBeCloseTo(topLeft[1], 3); // no perspective left
      expect(bottomLeft[0]).toBeCloseTo(topLeft[0], 3);
      // The top left is where the page draws it, so text is not cut at its beginning.
      expect(topLeft[0]).toBeCloseTo(-MARGIN * view.window.width, 3);
      expect(topLeft[1]).toBeCloseTo(-MARGIN * view.window.height, 3);
    }
  });

  it("are reached without the camera going through walls or furniture", () => {
    const curve = new CubicBezierCurve3();
    const point = new Vector3();
    const hits = new Set<string>();
    for (const c of computers) {
      const { position } = screenPose(c, DESKTOP);
      for (const [x, z] of placesFor(c).filter((_, i) => i % 3 === 0)) {
        for (const turn of [-1.2, 0, 1.2]) {
          const follow = computeFollowCamera([x, FLOOR_Y, z], lookingAt(c, x, z) + turn, 0.3, 6.5, world);
          setPath(curve, new Vector3(...follow.position), new Vector3(x, FLOOR_Y + HEAD_HEIGHT, z), c, position);
          for (let t = 0; t <= 1; t += 0.02) {
            curve.getPoint(t, point);
            expect(point.y).toBeLessThan(FLOOR_Y + plan.height - 0.1);
            const inside = resolveCircle(world, point.x, point.z, 0.05, point.y - 0.08, 0);
            // Over the desk the computer stands on, the camera is above the desk's own height.
            if (inside.collided && Math.hypot(inside.x - point.x, inside.z - point.z) > 0.08) hits.add(`${c.id} from ${(x - toWorld(plan, 0, 0)[0]).toFixed(1)},${(z - toWorld(plan, 0, 0)[1]).toFixed(1)}`);
          }
        }
      }
    }
    expect([...hits]).toEqual([]);
  });
});

describe("the flight", () => {
  it("starts and ends at rest and never goes back", () => {
    const leg = { from: 0, speed: 0, to: 1, duration: 1.6 };
    expect(glide(leg, 0)).toEqual({ value: 0, speed: 0 });
    expect(glide(leg, 1.6).value).toBeCloseTo(1);
    expect(glide(leg, 1.6).speed).toBeCloseTo(0);
    for (let t = 0, last = 0; t <= 1.6; t += 0.05) {
      expect(glide(leg, t).value).toBeGreaterThanOrEqual(last - 1e-9);
      last = glide(leg, t).value;
    }
  });

  it("turns round half way without a jump in place or speed", () => {
    const there = glide({ from: 0, speed: 0, to: 1, duration: 1.6 }, 0.8);
    const back = { from: there.value, speed: there.speed, to: 0, duration: 0.8 };
    expect(glide(back, 0)).toEqual(there);
    expect(glide(back, 0.8).value).toBeCloseTo(0);
  });

  it("takes between 1.2 and 2 seconds from anywhere", () => {
    for (const distance of [0, 2, 5, 12]) for (const turn of [0, 1, Math.PI]) {
      expect(flightTime(distance, turn)).toBeGreaterThanOrEqual(1.2);
      expect(flightTime(distance, turn)).toBeLessThanOrEqual(2);
    }
  });

  it("turns the short way", () => {
    expect(unwrap(-3, 3)).toBeCloseTo(-3 + Math.PI * 2);
    expect(unwrap(3, 3.1)).toBe(3);
  });
});

describe("using a computer", () => {
  const state = () => useComputerStore.getState();
  const id = COMPUTERS["nodejs-building"][0]!.id;
  beforeEach(() => {
    state().reset();
    useInteractionStore.getState().close();
    useInteriorStore.setState({ insideId: "nodejs-building", phase: "idle", targetId: null, failed: false });
    setInputEnabled(true);
  });

  it("goes there and back, with the player held meanwhile, again and again", () => {
    for (let i = 0; i < 5; i++) {
      interact(id);
      expect([state().phase, state().computerId, inputStore.getState().enabled]).toEqual(["entering", id, false]);
      interact(COMPUTERS["nodejs-building"][1]!.id); // a second E changes nothing
      pressKey("KeyE");
      expect([state().computerId, inputStore.getState().pendingInteract]).toEqual([id, false]);
      state().arrive();
      expect(state().phase).toBe("using");
      state().leave();
      expect([state().phase, inputStore.getState().enabled]).toEqual(["leaving", false]);
      state().arrive();
      expect([state().phase, state().computerId, inputStore.getState().enabled]).toEqual(["idle", null, true]);
    }
  });

  it("can be left half way", () => {
    interact(id);
    state().leave();
    state().arrive();
    expect([state().phase, inputStore.getState().enabled]).toEqual(["idle", true]);
  });

  it("ends when the player is taken out of the room", () => {
    interact(id);
    state().arrive();
    useInteriorStore.getState().reset();
    expect([state().phase, useInteriorStore.getState().insideId, inputStore.getState().enabled]).toEqual(["idle", null, true]);
  });
});

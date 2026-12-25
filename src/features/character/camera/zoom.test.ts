import { beforeEach, describe, expect, it } from "vitest";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { consumeCamera, consumeDriving, consumeMovement, pressKey, releaseKey, resetInput, setInputEnabled } from "../input/inputStore";
import { boxCollider, raycastColliders, type CollisionWorld } from "../physics/collision";
import { useCameraStore } from "./cameraStore";
import { computeFollowCamera, DEFAULT_FOLLOW_CAMERA } from "./followCamera";
import { easeDistance, followRate, nextView, settled, wheelSteps, ZOOM, zoomed, zoomLimits, ZoomKeys } from "./zoom";

const street = zoomLimits();
const room = zoomLimits(DEFAULT_FOLLOW_CAMERA, 4.4);

describe("zoom range", () => {
  it("starts at the standard view and holds every view within its limits", () => {
    expect(street).toEqual({ min: 1.2, max: 12 });
    expect(useCameraStore.getInitialState().followDistance).toBe(4);
    for (const view of [ZOOM.start, ...ZOOM.views]) {
      expect(view).toBeGreaterThanOrEqual(street.min);
      expect(view).toBeLessThanOrEqual(street.max);
    }
  });

  it("zooms by steps and stops at both limits", () => {
    expect(zoomed(4, -1, street)).toBeCloseTo(4 / ZOOM.step);
    expect(zoomed(4, 1, street)).toBeCloseTo(4 * ZOOM.step);
    expect(zoomed(4, -100, street)).toBe(1.2);
    expect(zoomed(4, 100, street)).toBe(12);
    expect(zoomed(4, 0, street)).toBe(4);
  });

  it("answers the first step in a room and keeps the street's choice when zooming out there", () => {
    expect(zoomed(9, -1, room)).toBeCloseTo(4.4 / ZOOM.step);
    expect(zoomed(9, 1, room)).toBe(9);
  });

  it("goes through close, standard and far, and round again", () => {
    expect([1.2, 2, 4, 8, 12].map((d) => nextView(d, street))).toEqual([2, 4, 8, 2, 2]);
    expect(nextView(9, room)).toBe(2); // 4 m would hardly differ from the room's 4.4 m, 8 m not at all
  });

  it("clamps what the store is given", () => {
    useCameraStore.getState().setFollowDistance(0);
    expect(useCameraStore.getState().followDistance).toBe(1.2);
    useCameraStore.getState().setFollowDistance(99);
    expect(useCameraStore.getState().followDistance).toBe(12);
    useCameraStore.getState().setFollowDistance(4);
  });

  it("replaces the distance of the old range and keeps the sensitivity", async () => {
    const migrate = useCameraStore.persist.getOptions().migrate!;
    expect(await migrate({ followDistance: 6.5, sensitivity: 1.4 }, 1)).toEqual({ followDistance: 4, sensitivity: 1.4 });
    expect(await migrate(undefined, 0)).toEqual({ followDistance: 4, sensitivity: 1 });
  });
});

describe("wheel", () => {
  it("counts one step per notch, away for down and closer for up", () => {
    expect(wheelSteps({ deltaY: 120, deltaMode: 0 }, Infinity)).toBe(1);
    expect(wheelSteps({ deltaY: -4, deltaMode: 0 }, 400)).toBe(-1); // a slow notch on a Mac
    expect(wheelSteps({ deltaY: 3, deltaMode: 1 }, 400)).toBe(1);
    expect(Math.abs(wheelSteps({ deltaY: 0, deltaMode: 0 }, 400))).toBe(0);
  });

  it("does not race on a trackpad's stream of events", () => {
    let steps = 0;
    for (let i = 0; i < 60; i += 1) steps += wheelSteps({ deltaY: 12, deltaMode: 0 }, 1000 / 60);
    expect(steps).toBeCloseTo(20, 0);
  });
});

describe("keys", () => {
  beforeEach(() => resetInput());

  it("steps at once, then repeats while held at any frame rate", () => {
    const total = (fps: number) => {
      const keys = new ZoomKeys();
      let steps = keys.steps(-1, -1, 1 / fps);
      for (let i = 0; i < fps; i += 1) steps += keys.steps(0, -1, 1 / fps);
      return steps;
    };
    expect(total(60)).toBeCloseTo(-11, 0);
    expect(Math.abs(total(20) - total(144))).toBeLessThanOrEqual(1);
    const tapped = new ZoomKeys();
    expect([tapped.steps(1, 0, 0.016), tapped.steps(0, 0, 0.016)]).toEqual([1, 0]);
  });

  it("reads + and − of both key blocks, and a press shorter than a frame", () => {
    for (const [code, steps] of [["Equal", -1], ["NumpadAdd", -1], ["Minus", 1], ["NumpadSubtract", 1]] as const) {
      pressKey(code);
      releaseKey(code);
      expect(consumeCamera()).toEqual({ zoomPresses: steps, zoomHeld: 0, nextView: false });
    }
    pressKey("Minus");
    consumeCamera();
    expect(consumeCamera()).toEqual({ zoomPresses: 0, zoomHeld: 1, nextView: false });
  });

  it("neither moves the player nor stops them", () => {
    pressKey("KeyW");
    pressKey("Equal");
    expect(consumeMovement()).toMatchObject({ x: 0, y: 1, jumpPressed: false, interactPressed: false });
    expect(consumeCamera().zoomPresses).toBe(-1);
  });

  it("keeps C for the walking camera's frame, but not once a car has used it", () => {
    pressKey("KeyC");
    consumeMovement();
    expect(consumeCamera().nextView).toBe(true);
    expect(consumeCamera().nextView).toBe(false);
    releaseKey("KeyC");
    pressKey("KeyC");
    expect(consumeDriving().cameraPressed).toBe(true);
    expect(consumeCamera().nextView).toBe(false);
  });

  it("does nothing while a dialog is open", () => {
    setInputEnabled(false);
    pressKey("Equal");
    pressKey("KeyC");
    expect(consumeCamera()).toEqual({ zoomPresses: 0, zoomHeld: 0, nextView: false });
    setInputEnabled(true);
    expect(consumeCamera().zoomPresses).toBe(0);
  });
});

describe("motion", () => {
  it("eases to the distance alike at 30 and 144 frames a second, without overshooting", () => {
    const after = (fps: number, seconds: number) => {
      let d = 12;
      for (let i = 0; i < fps * seconds; i += 1) {
        const next = easeDistance(d, 1.2, 1 / fps, false);
        expect(next).toBeLessThanOrEqual(d);
        expect(next).toBeGreaterThanOrEqual(1.2);
        d = next;
      }
      return d;
    };
    expect(after(30, 0.2)).toBeCloseTo(after(144, 0.2), 0);
    expect(after(60, 2)).toBe(1.2);
  });

  it("follows closer from near by and takes the view over gently", () => {
    expect(followRate(12)).toBe(10);
    expect(followRate(4)).toBe(10);
    expect(followRate(1.2)).toBeGreaterThan(30);
    expect(settled(followRate(1.2), 0)).toBe(10);
    expect(settled(followRate(1.2), 5)).toBe(followRate(1.2));
  });
});

describe("walls", () => {
  const wall: CollisionWorld = { colliders: [boxCollider("wall", [5, 0], [10, 100], 20)], walkables: [], bounds: { minX: -99, maxX: 99, minZ: -99, maxZ: 99 } };

  it("keeps the same gap behind the player and a sideways gap along a wall", () => {
    // The wall's face is x = 0; the player stands 3 m from it with the camera towards it.
    expect(computeFollowCamera([-3, 0, 0], Math.PI / 2, 0, 12, wall).position[0]).toBeCloseTo(-0.35);
    for (let yaw = 0; yaw <= Math.PI; yaw += 0.02) {
      const { position } = computeFollowCamera([-1, 0, 0], yaw, 0.1, 12, wall);
      expect(position[0]).toBeLessThan(-0.19);
    }
  });

  it("does not narrow the view of someone walking right along it", () => {
    const { distance, obstructed } = computeFollowCamera([-0.35, 0, 0], 0, 0.3, 4, wall);
    expect([distance, obstructed]).toEqual([4, false]);
  });

  it("never puts the camera into a building of the city, at any distance", () => {
    const city = buildCollisionWorld(Infinity);
    const solids = city.colliders.filter((c) => c.kind === "box" && !c.seeThrough && c.minY === undefined);
    let tested = 0;
    for (const c of solids) {
      if (c.kind !== "box") continue;
      const x = c.maxX + 1.5;
      const z = (c.minZ + c.maxZ) / 2;
      if (raycastColliders(city, [x, 1.65, z], [0, 1, 0], 0.1, 0.35) < 0.1) continue; // somebody else's wall
      for (const distance of [1.2, 4, 12]) {
        for (let yaw = 0; yaw < 6.2; yaw += 0.4) {
          const { position: p } = computeFollowCamera([x, 0, z], yaw, 0.32, distance, city);
          const inside = solids.some((s) => s.kind === "box" && p[0] > s.minX && p[0] < s.maxX && p[2] > s.minZ && p[2] < s.maxZ && p[1] < s.height);
          expect(inside).toBe(false);
          tested += 1;
        }
      }
    }
    expect(tested).toBeGreaterThan(500);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { Group } from "three";
import { pressKey, releaseKey, resetInput } from "@/features/character/input/inputStore";
import { createCharacterState } from "@/features/character/controllers/characterController";
import { resolveCircle, type CollisionWorld } from "@/features/character/physics/collision";
import { SPAWN, type CharacterRuntime } from "@/features/character/runtime";
import { buildOpenWorld } from "@/features/world/config/worldLayout";
import { GUIDE_SPOT } from "@/features/career/guidePlace";
import { BESIDE, FRONT, MODEL, REAR, RIDE } from "./config/scooter";
import { DISMOUNT, MOUNT, sampleMove } from "./moves";
import { steerLimit, stepRide, type RideState } from "./physics";
import { HOME, onScooter, parkScooter, requestScooter, scooter, scooterColliders, scooterInReach, toLocal, toWorld } from "./runtime";
import { useScooterStore } from "./store";
import { bringScooter, createScooterLoop, runScooterFrame, type ScooterLoop } from "./systems/scooterLoop";

const DT = 1 / 60;
const still = (): RideState => ({ x: 0, z: 0, yaw: 0, speed: 0, steer: 0, lean: 0, accel: 0 });

describe("riding", () => {
  it("reaches 25 km/h and no more, and brakes to a stand", () => {
    const s = still();
    for (let i = 0; i < 60 * 15; i += 1) stepRide(s, { throttle: 1, steer: 0 }, DT);
    expect(s.speed).toBeGreaterThan(6.8);
    expect(s.speed).toBeLessThanOrEqual(RIDE.topSpeed);
    let way = -s.z;
    while (s.speed > 0) stepRide(s, { throttle: -1, steer: 0 }, DT);
    way += s.z;
    expect(way).toBeGreaterThan(5);
    expect(way).toBeLessThan(9);
  });

  it("turns left for left, leans into the bend, and steers less the faster it is", () => {
    const s = still();
    for (let i = 0; i < 180; i += 1) stepRide(s, { throttle: 1, steer: 1 }, DT);
    expect(s.yaw).toBeGreaterThan(0.3);
    expect(s.x).toBeGreaterThan(0);
    expect(s.lean).toBeGreaterThan(0.15);
    expect(s.lean).toBeLessThan(0.35);
    expect(steerLimit(7)).toBeLessThan(steerLimit(2));
  });
});

describe("getting on and off", () => {
  it.each([["on", MOUNT], ["off", DISMOUNT]] as const)("always has a foot on the ground or the deck while getting %s", (_, move) => {
    for (let t = 0; t <= move.duration; t += 0.02) {
      const { footLeft, footRight } = sampleMove(move, t);
      const stands = ([x, y]: readonly number[]) => y! < 0.005 || (Math.abs(y! - MODEL.deck) < 0.005 && Math.abs(x!) < 0.1);
      expect(stands(footLeft) || stands(footRight), `at ${t.toFixed(2)} s`).toBe(true);
    }
  });

  it("gets off to the pose that getting on starts from", () => {
    const [on, off] = [sampleMove(MOUNT, 0), sampleMove(DISMOUNT, DISMOUNT.duration)];
    expect(off.root).toEqual(on.root);
    expect(off.footLeft).toEqual(on.footLeft);
    expect(off.footRight).toEqual(on.footRight);
    expect([off.stand, off.handLeft, off.handRight, off.legs]).toEqual([1, 0, 0, 0]);
    expect(sampleMove(MOUNT, MOUNT.duration).footLeft).toEqual(sampleMove(DISMOUNT, 0).footLeft);
  });
});

describe("in the city", () => {
  const world = buildOpenWorld(0);
  let runtime: CharacterRuntime;
  let loop: ScooterLoop;
  const node = new Group();
  const run = (seconds: number, w: CollisionWorld = world) => {
    for (let i = 0; i < seconds * 60; i += 1) runScooterFrame(loop, runtime, w, node, DT);
  };

  beforeEach(() => {
    resetInput();
    parkScooter(HOME, 0);
    useScooterStore.getState().set({ phase: "parked", nearby: false });
    runtime = { character: createCharacterState(SPAWN.x, SPAWN.z, SPAWN.yaw, world), cameraYaw: 0, cameraPitch: 0.3, cameraDistance: 4, cameraCanvas: null, clip: "Idle" };
    loop = createScooterLoop();
  });

  it("stands free beside the place where players arrive, within their reach", () => {
    parkScooter(HOME, 0);
    scooterColliders().forEach((c) => (c.passable = true));
    for (const along of [FRONT, 0, REAR]) {
      const [x, z] = toWorld(0, along);
      const free = resolveCircle(world, x, z, RIDE.radius, 0.1, RIDE.kerb);
      expect(Math.hypot(free.x - x, free.z - z)).toBeLessThan(0.01);
    }
    expect(scooterInReach(SPAWN.x, SPAWN.z, null)).toBe(true);
    expect(toLocal(SPAWN.x, SPAWN.z)[0]).toBeGreaterThan(0);
  });

  it("stands on the paving of the plaza, not in it", () => {
    run(0.1);
    expect(scooter.y).toBeCloseTo(runtime.character.y, 2);
    expect(scooter.y).toBeGreaterThan(0.1);
  });

  it("is mounted, ridden, stopped and left standing where the ride ended", () => {
    requestScooter();
    run(6);
    expect(scooter.phase).toBe("riding");
    expect(scooter.stand).toBe(0);
    expect(scooter.foot.on).toBe("ground");

    pressKey("KeyW");
    run(2);
    expect(scooter.foot.on).toBe("deck");
    expect(scooter.ride.speed).toBeGreaterThan(2);
    expect(Math.hypot(runtime.character.x - scooter.ride.x, runtime.character.z - scooter.ride.z)).toBeLessThan(0.2);
    releaseKey("KeyW");

    pressKey("KeyE");
    releaseKey("KeyE");
    run(6);
    expect(onScooter()).toBe(false);
    expect([scooter.stand, scooter.ride.speed]).toEqual([1, 0]);
    const [side, along] = toLocal(runtime.character.x, runtime.character.z);
    expect(side).toBeCloseTo(BESIDE[0], 2);
    expect(along).toBeCloseTo(BESIDE[2], 2);
    // The player on foot is not pushed away from it.
    const free = resolveCircle(world, runtime.character.x, runtime.character.z, 0.35, runtime.character.y, 0.4);
    expect(free.collided).toBe(false);
  });

  it("keeps the pushing foot where it stands on the ground while the scooter leaves", () => {
    requestScooter();
    run(6);
    const before = toWorld(scooter.foot.position[0], scooter.foot.position[2]);
    pressKey("KeyW");
    run(0.3);
    expect(scooter.foot.on).toBe("ground");
    const after = toWorld(scooter.foot.position[0], scooter.foot.position[2]);
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(0.01);
  });

  it("walks around the scooter from its other side", () => {
    const [x, z] = toWorld(-0.8, 0);
    Object.assign(runtime.character, { x, z });
    requestScooter();
    run(7);
    expect(scooter.phase).toBe("riding");
  });

  it("does not go through a wall", () => {
    const walled = { ...world, colliders: [{ kind: "box" as const, id: "wall", minX: -20, maxX: 20, minZ: 14, maxZ: 15, height: 3 }] };
    requestScooter();
    run(6, walled);
    pressKey("KeyW");
    run(5, walled);
    expect(scooter.ride.z).toBeGreaterThan(15);
    expect(Math.abs(scooter.ride.speed)).toBeLessThan(1.5);
    expect(scooter.foot.on).toBe("ground");
  });

  it("lets a door go first right after getting off, until the player has walked away", () => {
    const [x, z] = toWorld(BESIDE[0], BESIDE[2]);
    const door = [x + 1, z] as const;
    scooter.justLeft = true;
    expect(scooterInReach(x, z, door)).toBe(false);
    expect(scooterInReach(x, z, null)).toBe(true);
    scooterInReach(x + 5, z, null);
    expect(scooterInReach(x, z, door)).toBe(true);
  });

  it("leaves E to the guide or the door the player is nearer to", () => {
    parkScooter(HOME, HOME.y);
    const guide = GUIDE_SPOT.point;
    // Between the two on the plaza: a new player who walks up to the guide talks to them.
    expect(scooterInReach(1, 20.2, guide)).toBe(true);
    expect(scooterInReach(1.3, 20, guide)).toBe(false);
    // Fast travel puts the player on the door's own place, with the scooter beside them.
    const there = createCharacterState(0, 40, 0, world);
    bringScooter(world, there);
    expect(scooterInReach(there.x, there.z, [there.x, there.z])).toBe(false);
  });

  it("comes along on fast travel when there is room", () => {
    const there = createCharacterState(0, 40, 0, world);
    bringScooter(world, there);
    expect(scooter.phase).toBe("parked");
    expect(scooterInReach(there.x, there.z, null)).toBe(true);
  });
});

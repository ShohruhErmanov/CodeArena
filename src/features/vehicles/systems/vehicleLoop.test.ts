import { beforeEach, describe, expect, it, vi } from "vitest";
import { Group } from "three";
import { consumeMovement, pressKey, releaseKey, resetInput } from "@/features/character/input/inputStore";
import { createCharacterState } from "@/features/character/controllers/characterController";
import type { CharacterRuntime } from "@/features/character/runtime";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { ownedCarSpec } from "../config/ownedCars";
import { ownedId } from "../ownedId";
import { driver, getVehicle, requestVehicleEntry, resetVehicles, setOwnedCar } from "../runtime";
import { useVehicleStore } from "../store";
import type { CylinderCollider } from "@/features/character/physics/collision";
import { createVehicleLoop, runVehicleFrame } from "./vehicleLoop";

const world = buildCollisionWorld(0);

function setup(id = "malibu") {
  resetVehicles();
  resetInput();
  useVehicleStore.setState({ phase: "onFoot", nearby: null, vehicleId: null, notice: null, camera: "thirdPerson" });
  const car = getVehicle(id)!;
  // Stand a step out from the driver's door.
  const s = car.state;
  const [out, along] = [car.spec.doorside[0] + 0.3, car.spec.doorside[2] + 0.2];
  const x = s.x + out * Math.cos(s.yaw) + along * Math.sin(s.yaw);
  const z = s.z - out * Math.sin(s.yaw) + along * Math.cos(s.yaw);
  const runtime: CharacterRuntime = { character: createCharacterState(x, z, 0, world), cameraYaw: 0, cameraPitch: 0.3, cameraDistance: 6, cameraCanvas: null, clip: "Idle" };
  const node = new Group();
  const loop = createVehicleLoop();
  const frames = (seconds: number, each?: (t: number) => void) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      each?.(t);
      runVehicleFrame(loop, runtime, world, node, 1 / 60);
    }
  };
  return { car, runtime, node, frames };
}

const tap = (code: string) => {
  pressKey(code);
  releaseKey(code);
};

describe("vehicle loop", () => {
  beforeEach(() => resetVehicles());

  it("shows the prompt at the driver's door, gets in, opens and closes the door", () => {
    const { car, runtime, frames } = setup();
    frames(0.1);
    expect(useVehicleStore.getState().nearby?.id).toBe("malibu");
    requestVehicleEntry("malibu");
    let opened = false;
    frames(6, () => {
      opened ||= car.door.amount > 0.9;
    });
    expect(opened).toBe(true);
    expect(driver.machine.phase).toBe("seated");
    expect(useVehicleStore.getState().phase).toBe("seated");
    expect(car.door.phase).toBe("closed");
    expect(runtime.vehiclePose).not.toBeNull();
  });

  describe("somebody's car", () => {
    const id = ownedId("bmw-m2");
    const park = (authorize: () => Promise<"notOwner" | null>) => {
      resetVehicles();
      const { x, y, z, yaw } = getVehicle("malibu")!.state;
      getVehicle("malibu")!.state.x += 40;
      setOwnedCar("bmw-m2", { spec: ownedCarSpec("bmw-m2", "BMW M2"), place: { x, y, z, yaw }, authorize });
      const s = getVehicle(id)!;
      const [out, along] = [s.spec.doorside[0] + 0.3, s.spec.doorside[2]];
      const runtime: CharacterRuntime = { character: createCharacterState(x + out * Math.cos(yaw) + along * Math.sin(yaw), z - out * Math.sin(yaw) + along * Math.cos(yaw), 0, world), cameraYaw: 0, cameraPitch: 0.3, cameraDistance: 6, cameraCanvas: null, clip: "Idle" };
      const loop = createVehicleLoop();
      return (seconds: number) => {
        for (let t = 0; t < seconds; t += 1 / 60) runVehicleFrame(loop, runtime, world, new Group(), 1 / 60);
      };
    };

    it("stays shut when the request did not come from the server's yes", () => {
      const frames = park(async () => null);
      frames(0.1);
      expect(useVehicleStore.getState().nearby?.id).toBe(id);
      driver.request = id;
      frames(6);
      expect(driver.machine.phase).toBe("onFoot");
      expect(useVehicleStore.getState().notice?.reason).toBe("notOwner");
    });
    it("stays shut for everybody but the owner", async () => {
      const frames = park(async () => "notOwner");
      frames(0.1);
      requestVehicleEntry(id);
      await vi.waitFor(() => expect(useVehicleStore.getState().notice?.reason).toBe("notOwner"));
      frames(6);
      expect(driver.machine.phase).toBe("onFoot");
    });
    it("opens for its owner, once for each yes", async () => {
      const frames = park(async () => null);
      frames(0.1);
      requestVehicleEntry(id);
      await vi.waitFor(() => expect(driver.request).toBe(id));
      frames(6);
      expect(driver.machine).toMatchObject({ phase: "seated", vehicleId: id });
      expect(driver.approved).toBeNull();
    });
  });

  it("ignores E mashed while getting in: the driver stays seated", () => {
    const { frames } = setup();
    frames(0.1);
    requestVehicleEntry("malibu");
    let presses = 0;
    frames(6, (t) => {
      // Only while getting in: once seated, E is a real request to get out.
      if (driver.machine.phase === "entering" && Math.round(t * 60) % 20 === 0) {
        tap("KeyE");
        presses += 1;
      }
    });
    expect(presses).toBeGreaterThan(5);
    expect(driver.machine.phase).toBe("seated");
  });

  it("drives, refuses to let the driver out while moving, then gets out beside the door", () => {
    const { car, runtime, frames } = setup();
    frames(0.1);
    requestVehicleEntry("malibu");
    frames(6);
    const start = { x: car.state.x, z: car.state.z };
    pressKey("KeyS"); // reverse away from the Gentra parked ahead
    frames(2.5);
    expect(car.state.speed).toBeLessThan(-1);
    tap("KeyE");
    frames(0.1);
    expect(useVehicleStore.getState().notice?.reason).toBe("moving");
    expect(driver.machine.phase).toBe("seated");
    releaseKey("KeyS");
    pressKey("Space"); // handbrake to a stop
    frames(1.5);
    releaseKey("Space");
    frames(0.5);
    expect(Math.abs(car.state.speed)).toBeLessThan(0.6);
    expect(Math.hypot(car.state.x - start.x, car.state.z - start.z)).toBeGreaterThan(2);
    tap("KeyE");
    let doorOpened = false;
    frames(6, () => {
      doorOpened ||= car.door.amount > 0.95;
    });
    expect(doorOpened).toBe(true);
    expect(car.door.amount).toBe(0);
    expect(driver.machine.phase).toBe("onFoot");
    expect(runtime.vehiclePose).toBeNull();
    // Out on the driver's side, next to the car, not inside it.
    const dx = runtime.character.x - car.state.x;
    const dz = runtime.character.z - car.state.z;
    const side = dx * Math.cos(car.state.yaw) - dz * Math.sin(car.state.yaw);
    expect(side).toBeGreaterThan(car.spec.width / 2);
  });

  for (const id of ["gentra", "tahoe", "traverse", "equinox", "onix", "cobalt", "damas", "captiva", "tracker", "monza"]) {
    it(`gets in and out of the ${id} without a jump of the body`, () => {
      const { car, runtime, frames } = setup(id);
      frames(0.1);
      requestVehicleEntry(id);
      let last = { x: runtime.character.x, z: runtime.character.z };
      let farthest = 0;
      const watch = () => {
        farthest = Math.max(farthest, Math.hypot(runtime.character.x - last.x, runtime.character.z - last.z));
        last = { x: runtime.character.x, z: runtime.character.z };
      };
      frames(7.5, watch);
      expect(driver.machine.phase).toBe("seated");
      expect(car.engine.rpm).toBeGreaterThan(400);
      tap("KeyE");
      frames(7, watch);
      expect(driver.machine.phase).toBe("onFoot");
      expect(car.door.phase).toBe("closed");
      expect(car.engine.running).toBe(false);
      // 60 steps a second: 7 cm a step would be over 4 m/s, faster than anybody climbs into a car.
      expect(farthest).toBeLessThan(0.07);
    });
  }

  it("does not start getting in where the door cannot open", () => {
    const { car, frames } = setup();
    const { state } = car;
    // The Gentra left right beside the driver's door. The shared world holds the colliders it was built with.
    const gentra = world.colliders.filter((c): c is CylinderCollider => c.id.startsWith("vehicle-gentra-"));
    const before = gentra.map(({ x, z }) => ({ x, z }));
    for (const c of gentra) {
      c.x = state.x + 2.6 * Math.cos(state.yaw);
      c.z = state.z - 2.6 * Math.sin(state.yaw);
    }
    frames(0.1);
    requestVehicleEntry("malibu");
    frames(0.1);
    expect(driver.machine.phase).toBe("onFoot");
    expect(useVehicleStore.getState().notice?.reason).toBe("blocked");
    gentra.forEach((c, i) => Object.assign(c, before[i]));
  });

  it("works the lights from the keys, brakes with brake lights, and leaves the hazard lights on", () => {
    const { car, frames } = setup();
    // The same keys do nothing on foot, and are not kept for later.
    tap("KeyL");
    consumeMovement();
    frames(0.1);
    requestVehicleEntry("malibu");
    frames(7);
    car.lights.headlights = false;
    tap("KeyL");
    tap("KeyV");
    pressKey("KeyH");
    frames(0.2);
    expect(car.lights).toMatchObject({ headlights: true, indicator: "hazard" });
    expect(car.horn).toBe(true);
    expect(useVehicleStore.getState()).toMatchObject({ headlights: true, indicator: "hazard", status: "ready" });
    releaseKey("KeyH");
    pressKey("KeyS");
    frames(1.5);
    expect(car.lamps).toMatchObject({ reverse: 1, brake: 0 });
    expect(useVehicleStore.getState()).toMatchObject({ gear: "R", status: "reversing" });
    releaseKey("KeyS");
    pressKey("KeyW");
    frames(0.05);
    expect(car.lamps.brake).toBe(1);
    releaseKey("KeyW");
    pressKey("Space");
    frames(2);
    releaseKey("Space");
    tap("KeyE");
    frames(7);
    expect(driver.machine.phase).toBe("onFoot");
    expect(car.lights).toMatchObject({ headlights: false, indicator: "hazard" });
    expect(car.horn).toBe(false);
  });

  it("holds the car still while the driver climbs out of one that was still creeping", () => {
    const { car, frames } = setup();
    frames(0.1);
    requestVehicleEntry("malibu");
    frames(7);
    car.state.speed = -0.4;
    tap("KeyE");
    frames(0.2);
    expect(driver.machine.phase).toBe("exiting");
    expect(car.state.speed).toBe(0);
  });

  it("cycles the camera with C and puts the car back on its last clear spot with R", () => {
    const { car, frames } = setup();
    frames(0.1);
    requestVehicleEntry("malibu");
    frames(6);
    tap("KeyC");
    frames(0.05);
    expect(useVehicleStore.getState().camera).toBe("cockpit");
    pressKey("KeyS");
    frames(3);
    releaseKey("KeyS");
    const safe = { ...car.lastSafe };
    tap("KeyR");
    frames(1 / 60);
    expect(car.state.speed).toBe(0);
    expect(car.state.steer).toBe(0);
    expect(Math.hypot(car.state.x - safe.x, car.state.z - safe.z)).toBeLessThan(0.05);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { Group } from "three";
import { pressKey, releaseKey, resetInput } from "@/features/character/input/inputStore";
import { createCharacterState } from "@/features/character/controllers/characterController";
import type { CharacterRuntime } from "@/features/character/runtime";
import { buildCollisionWorld } from "@/features/world/config/worldLayout";
import { driver, getVehicle, requestVehicleEntry, resetVehicles } from "../runtime";
import { useVehicleStore } from "../store";
import { createVehicleLoop, runVehicleFrame } from "./vehicleLoop";

const world = buildCollisionWorld(0);

function setup() {
  resetVehicles();
  resetInput();
  useVehicleStore.setState({ phase: "onFoot", nearby: null, vehicleId: null, notice: null, camera: "thirdPerson" });
  const car = getVehicle("malibu")!;
  // Stand a step from the driver's door (car frame (1.6, 0, -0.1)).
  const s = car.state;
  const x = s.x + 1.6 * Math.cos(s.yaw) - 0.1 * Math.sin(s.yaw);
  const z = s.z - 1.6 * Math.sin(s.yaw) - 0.1 * Math.cos(s.yaw);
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

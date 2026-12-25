import type { CollisionWorld } from "@/features/character/physics/collision";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { currentSpot } from "@/features/world/map/currentSpot";
import { ownedCarSpec } from "@/features/vehicles/config/ownedCars";
import { driver, OWNED_ID, setOwnedCar, type VehicleRuntime } from "@/features/vehicles/runtime";
import { findSpawn, isClear } from "@/features/vehicles/spawnPoint";
import type { Refusal } from "@/features/vehicles/state/vehicleMachine";
import { ApiRequestError } from "@/lib/api/client";
import { vehiclesApi, type VehiclePlace } from "./api";
import { setOwnedSource } from "./liveSpot";
import { activeVehicle, useGarageStore, type WorldBridge } from "./store";

/** While driving the place is saved this often, seconds, and only after this many metres. */
const SAVE_EVERY = 4;
const SAVE_AFTER = 1;

/** The car now in the world. Module state, like the vehicle runtime: a new canvas must not move it. */
let present: { id: string; delivery: number; runtime: VehicleRuntime; saved: VehiclePlace } | null = null;
let clock = 0;

const inOwnCar = () => driver.machine.vehicleId === OWNED_ID;

export function bridgeTo(world: CollisionWorld): WorldBridge {
  return {
    inOwnCar,
    findPlace: (model) => {
      const at = currentSpot();
      return at && findSpawn(world, ownedCarSpec(model, model), at);
    },
  };
}

/** The server decides who drives; without its answer nobody does. */
async function mayDrive(id: string): Promise<Refusal | null> {
  try {
    await vehiclesApi.authorizeDriving(id);
    return null;
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status === 0 || error.status >= 500 || error.status === 429) return "unconfirmed";
    // Sent to the garage in another tab, or another account by now.
    void useGarageStore.getState().load();
    return "notOwner";
  }
}

/** Puts the active vehicle where the server knows it, or takes the car out of the world. */
export function bringCar(world: CollisionWorld, id: string | null, delivery: number): void {
  if (present && present.id === id && present.delivery === delivery) return;
  const vehicle = activeVehicle(useGarageStore.getState().garage);
  if (!id || vehicle?.id !== id || !vehicle.place) {
    if (present) setOwnedCar(null);
    present = null;
    setOwnedSource(null);
    return;
  }
  const spec = ownedCarSpec(vehicle.model.code, vehicle.model.name);
  // The own car that is still in the world must not stand in its own way.
  if (present) setOwnedCar(null);
  const stored = vehicle.place;
  // The city may have changed since it was left there.
  const place = isClear(world, spec, stored, -0.1) ? stored : (findSpawn(world, spec, stored) ?? stored);
  const runtime = setOwnedCar({ spec, place: { ...place, y: visualGroundHeight(world, place.x, place.z) + 0.02 }, authorize: () => mayDrive(id) })!;
  present = { id, delivery, runtime, saved: stored };
  setOwnedSource(runtime.state);
  savePlace();
}

/** Tells the server where the car is, if it has moved. */
export function savePlace(least = 0.1): void {
  if (!present) return;
  const { id, runtime, saved } = present;
  const { x, z, yaw } = runtime.state;
  if (Math.hypot(x - saved.x, z - saved.z) < least && Math.abs(yaw - saved.yaw) < 0.05) return;
  const place = { x: round(x), z: round(z), yaw: round(Math.atan2(Math.sin(yaw), Math.cos(yaw))) };
  present.saved = { x, z, yaw };
  vehiclesApi.move(id, place).then(
    () => useGarageStore.getState().notePlace(id, place),
    (error: unknown) => {
      if (present?.id !== id) return;
      if (error instanceof ApiRequestError && [403, 404, 409].includes(error.status)) void useGarageStore.getState().load();
      // Not saved: try again with the next move.
      else present.saved = saved;
    },
  );
}
const round = (value: number) => Math.round(value * 1000) / 1000;

/** Every frame: saves on the way now and then, and once the driver has got out. */
export function keepPlace(delta: number): void {
  if (!present) return;
  clock += delta;
  if (clock < (driver.machine.phase === "onFoot" ? 1 : SAVE_EVERY)) return;
  clock = 0;
  savePlace(inOwnCar() ? SAVE_AFTER : undefined);
}

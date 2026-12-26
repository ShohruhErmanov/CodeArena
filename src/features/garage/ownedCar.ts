import type { CollisionWorld } from "@/features/character/physics/collision";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { currentSpot } from "@/features/world/map/currentSpot";
import { ownedCarSpec } from "@/features/vehicles/config/ownedCars";
import { isOwnedId, ownedId } from "@/features/vehicles/ownedId";
import { driver, getVehicleRuntimes, moveVehicle, setOwnedCar, type VehicleRuntime } from "@/features/vehicles/runtime";
import { findSpawn, isBuiltOver, touches } from "@/features/vehicles/spawnPoint";
import type { Refusal } from "@/features/vehicles/state/vehicleMachine";
import { useVehicleStore } from "@/features/vehicles/store";
import { ApiRequestError } from "@/lib/api/client";
import type { OwnedCarCode } from "@/three/loaders/assetRegistry";
import { vehiclesApi, type OwnedVehicle, type VehiclePlace } from "./api";
import { setOwnedSource } from "./liveSpot";
import { useGarageStore, type WorldBridge } from "./store";

/** While driving the place is saved this often, seconds, and only after this many metres. */
const SAVE_EVERY = 4;
const SAVE_AFTER = 1;
/** A place that could not be saved is sent again after this long, doubling up to a minute, milliseconds. */
const RETRY_AFTER = 2000;

interface Present {
  id: string;
  code: OwnedCarCode;
  delivery: number;
  runtime: VehicleRuntime;
  /** What the server has confirmed. */
  saved: VehiclePlace;
  sending: boolean;
  failures: number;
  retryAt: number;
}

/** The player's cars now in the world, by vehicle id. Module state, like the vehicle runtime: a new canvas must not move them. */
const present = new Map<string, Present>();
let clock = 0;
let drivenBefore: string | null = null;

export const isInOwnCar = (code: OwnedCarCode) => driver.machine.vehicleId === ownedId(code);

export function bridgeTo(world: CollisionWorld): WorldBridge {
  return {
    inOwnCar: isInOwnCar,
    findPlace: (model) => {
      const at = currentSpot();
      const spot = at && findSpawn(world, ownedCarSpec(model, model), at);
      return spot && { ...spot, y: round(visualGroundHeight(world, spot.x, spot.z)) };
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

/**
 * Makes the world hold exactly the player's cars that are out, each once: missing ones are put where the server knows them,
 * those already there are left alone, and those that went to the garage or belong to somebody signed out are taken away.
 */
export function syncCars(world: CollisionWorld): void {
  const { garage, deliveries } = useGarageStore.getState();
  const out = new Map((garage?.vehicles ?? []).filter((v) => v.status === "ACTIVE" && v.place).map((v) => [v.id, v]));
  for (const car of [...present.values()]) if (!out.has(car.id)) takeAway(car);
  const arrived = [...out.values()].filter((v) => present.get(v.id)?.delivery !== (deliveries[v.id] ?? 0));
  for (const vehicle of arrived) put(world, vehicle, deliveries[vehicle.id] ?? 0);
  if (arrived.length > 0) makeRoom(world);
  for (const { id, code } of present.values()) useVehicleStore.getState().setPaint(ownedId(code), out.get(id)?.paint ?? null);
}

function takeAway({ id, code }: Present): void {
  setOwnedCar(code, null);
  setOwnedSource(id, null);
  present.delete(id);
}

function put(world: CollisionWorld, { id, model, place }: OwnedVehicle, delivery: number): void {
  const spec = ownedCarSpec(model.code, model.name);
  const stored = place!;
  // Exactly where it was left, on a kerb or close to another car too. Only a city that was rebuilt there moves it.
  const spot = isBuiltOver(world, spec, stored) ? (findSpawn(world, spec, stored) ?? stored) : stored;
  const y = visualGroundHeight(world, spot.x, spot.z) + 0.02;
  const runtime = setOwnedCar(model.code, { spec, place: { x: spot.x, z: spot.z, yaw: spot.yaw, y }, authorize: () => mayDrive(id) })!;
  present.set(id, { id, code: model.code, delivery, runtime, saved: stored, sending: false, failures: 0, retryAt: 0 });
  setOwnedSource(id, runtime.state);
}

/** A car of the city starts every visit at its own place. If the player has parked there meanwhile, that car is the one to move. */
function makeRoom(world: CollisionWorld): void {
  const own = [...present.values()].map((p) => p.runtime);
  for (const car of getVehicleRuntimes()) {
    if (isOwnedId(car.id) || car.id === driver.machine.vehicleId || !own.some((o) => touches(car, o))) continue;
    const spot = findSpawn(world, car.spec, car.state);
    if (spot) moveVehicle(car, { ...spot, y: visualGroundHeight(world, spot.x, spot.z) + 0.02 });
  }
}

const round = (value: number) => Math.round(value * 1000) / 1000;
const placeOf = ({ state }: VehicleRuntime): VehiclePlace => ({ x: round(state.x), y: round(state.y), z: round(state.z), yaw: round(Math.atan2(Math.sin(state.yaw), Math.cos(state.yaw))) });

function hasMoved({ runtime: { state }, saved }: Present, least: number): boolean {
  const turned = Math.abs(Math.atan2(Math.sin(state.yaw - saved.yaw), Math.cos(state.yaw - saved.yaw)));
  return Math.hypot(state.x - saved.x, state.z - saved.z) >= least || turned >= 0.05;
}

/** Tells the server where a car is. One request at a time per car, unless the page is about to go. */
async function save(car: Present, leaving: boolean): Promise<void> {
  if (!leaving && (car.sending || performance.now() < car.retryAt)) return;
  const place = placeOf(car.runtime);
  car.sending = true;
  try {
    await vehiclesApi.move(car.id, place, leaving);
    car.saved = place;
    car.failures = 0;
    car.retryAt = 0;
    useGarageStore.getState().notePlace(car.id, place);
  } catch (error) {
    if (present.get(car.id) !== car) return;
    // `saved` stays as it was, so the next look finds the car moved and sends its place again.
    car.retryAt = performance.now() + Math.min(60_000, RETRY_AFTER * 2 ** car.failures);
    car.failures += 1;
    if (error instanceof ApiRequestError && [403, 404, 409].includes(error.status)) void useGarageStore.getState().load();
  } finally {
    car.sending = false;
  }
}

/** Saves every car that is no longer where the server knows it. */
export function savePlaces({ leaving = false, least = 0.1 }: { leaving?: boolean; least?: number } = {}): void {
  for (const car of present.values()) if (hasMoved(car, driver.machine.vehicleId === car.runtime.id ? least : 0.1)) void save(car, leaving);
}

/** Every frame: saves now and then on the way, and at once when the driver has got out. */
export function keepPlaces(delta: number): void {
  const driven = driver.machine.vehicleId;
  const gotOut = drivenBefore !== null && driven === null;
  drivenBefore = driven;
  clock += delta;
  if (!gotOut && clock < (driven ? SAVE_EVERY : 1)) return;
  clock = 0;
  savePlaces({ least: SAVE_AFTER });
}

/** Test helper: an empty world again. */
export function resetOwnedCars(): void {
  for (const car of [...present.values()]) takeAway(car);
  clock = 0;
  drivenBefore = null;
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildOpenWorld } from "@/features/world/config/worldLayout";
import { dealershipSites } from "@/features/world/openworld/dealerships/site";
import { ownedId } from "@/features/vehicles/ownedId";
import { driver, getVehicle, getVehicleRuntimes, moveVehicle, resetVehicles } from "@/features/vehicles/runtime";
import { touches } from "@/features/vehicles/spawnPoint";
import { useVehicleStore } from "@/features/vehicles/store";
import { ApiRequestError } from "@/lib/api/client";
import { vehiclesApi, type OwnedVehicle, type VehiclePlace } from "./api";
import { ownedSpots } from "./liveSpot";
import { keepPlaces, resetOwnedCars, savePlaces, syncCars } from "./ownedCar";
import { useGarageStore } from "./store";

const world = buildOpenWorld(Infinity);
const M3 = ownedId("bmw-m3-e36");
const ONIX = ownedId("chevrolet-onix");
const vehicle = (code: "bmw-m3-e36" | "chevrolet-onix", place: VehiclePlace | null, paint: string | null = null): OwnedVehicle => ({
  id: `id-${code}`, plate: "CA 123 ABC", purchasePrice: 1, paidWith: "COINS", paint, purchasedAt: "2026-12-24T10:00:00Z", updatedAt: "2026-12-24T10:00:00Z",
  status: place ? "ACTIVE" : "GARAGED", place, model: { code, brand: code === "bmw-m3-e36" ? "BMW" : "CHEVROLET", name: code, category: "SEDAN", priceXp: 1, priceCoins: 1 },
});
/** On the road in front of the dealership, slanting, where no parking place is. */
const HERE = { x: 397.25, z: -310.125, yaw: 2.9 };
const THERE = { x: 60.5, z: 90.25, yaw: -1.2 };
const own = () => getVehicleRuntimes().filter((v) => v.id.startsWith("owned:"));
const show = (...vehicles: OwnedVehicle[]) => {
  useGarageStore.setState({ garage: { xpBalance: 0, vehicles } });
  syncCars(world);
};
const state = (id: string) => getVehicle(id)!.state;
const settled = () => new Promise((r) => setTimeout(r));

const [garage, vehicles] = [useGarageStore.getState(), useVehicleStore.getState()];
beforeEach(() => vi.spyOn(vehiclesApi, "move").mockResolvedValue({}));
afterEach(() => {
  resetOwnedCars();
  resetVehicles();
  useGarageStore.setState(garage, true);
  useVehicleStore.setState(vehicles, true);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the player's cars come back", () => {
  it("all of them, each once and exactly where it was left, with its own colour", () => {
    show(vehicle("bmw-m3-e36", HERE, "red"), vehicle("chevrolet-onix", THERE));
    syncCars(world);
    expect(own().map((v) => v.id)).toEqual([M3, ONIX]);
    expect(state(M3)).toMatchObject(HERE);
    expect(state(ONIX)).toMatchObject(THERE);
    expect(useVehicleStore.getState().paints).toMatchObject({ [M3]: "red" });
    savePlaces();
    expect(vehiclesApi.move).not.toHaveBeenCalled();
  });
  it("without moving when the garage is read again, or when another car is called", () => {
    show(vehicle("bmw-m3-e36", HERE));
    state(M3).x += 3;
    show(vehicle("bmw-m3-e36", HERE), vehicle("chevrolet-onix", THERE));
    expect(state(M3).x).toBe(HERE.x + 3);
    // Called to another place it does move.
    useGarageStore.setState({ deliveries: { "id-bmw-m3-e36": 1 } });
    show(vehicle("bmw-m3-e36", { ...HERE, z: -318 }), vehicle("chevrolet-onix", THERE));
    expect(state(M3)).toMatchObject({ ...HERE, z: -318 });
    expect(own()).toHaveLength(2);
  });
  it("on a kerb or right beside another car too, but not inside a building", () => {
    // Two metres to its side: no driver would get in there, but that is how they were left.
    const beside = { ...THERE, x: THERE.x - 2.05 * Math.cos(THERE.yaw), z: THERE.z + 2.05 * Math.sin(THERE.yaw) };
    show(vehicle("bmw-m3-e36", THERE), vehicle("chevrolet-onix", beside));
    expect([state(M3), state(ONIX)]).toMatchObject([THERE, beside]);
    resetOwnedCars();
    const { building } = dealershipSites()[0]!;
    show(vehicle("bmw-m3-e36", { x: building.x + building.width / 2, z: building.z, yaw: 0 }));
    expect(Math.hypot(state(M3).x - building.x - building.width / 2, state(M3).z - building.z)).toBeGreaterThan(2);
  });
  it("and a car of the city makes room for them, never the other way round", () => {
    const city = getVehicle("onix")!;
    const { x, z, yaw } = city.state;
    show(vehicle("bmw-m3-e36", { x: x + 0.5, z, yaw }));
    expect(state(M3)).toMatchObject({ x: x + 0.5, z, yaw });
    expect(touches(city, getVehicle(M3)!)).toBe(false);
  });
  it("and leave with the account, or into the garage", () => {
    show(vehicle("bmw-m3-e36", HERE), vehicle("chevrolet-onix", THERE));
    show(vehicle("bmw-m3-e36", HERE), vehicle("chevrolet-onix", null));
    expect(own().map((v) => v.id)).toEqual([M3]);
    useGarageStore.getState().forget();
    syncCars(world);
    expect(own()).toEqual([]);
    expect(ownedSpots(useGarageStore.getState().garage)).toEqual([]);
  });
});

describe("where a car is, is saved", () => {
  const drive = (by: number) => {
    driver.machine.vehicleId = M3;
    const s = state(M3);
    moveVehicle(getVehicle(M3)!, { x: s.x + by, y: 0.02, z: s.z, yaw: s.yaw });
  };
  beforeEach(() => show(vehicle("bmw-m3-e36", HERE), vehicle("chevrolet-onix", THERE)));

  it("every few seconds on the way, and at once when the driver gets out", async () => {
    drive(5);
    keepPlaces(1);
    expect(vehiclesApi.move).not.toHaveBeenCalled();
    keepPlaces(3.1);
    expect(vehiclesApi.move).toHaveBeenCalledExactlyOnceWith("id-bmw-m3-e36", { x: HERE.x + 5, y: 0.02, z: HERE.z, yaw: HERE.yaw }, false);
    await settled();
    drive(0.5);
    driver.machine.vehicleId = null;
    keepPlaces(0.016);
    expect(vehiclesApi.move).toHaveBeenCalledTimes(2);
    await settled();
    expect(useGarageStore.getState().garage!.vehicles[0]!.place).toMatchObject({ x: HERE.x + 5.5 });
    keepPlaces(5);
    expect(vehiclesApi.move).toHaveBeenCalledTimes(2);
  });
  it("again after a failure, a little later each time, until the server has it", async () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    const move = vi.mocked(vehiclesApi.move).mockRejectedValue(new ApiRequestError(0, "NETWORK_ERROR", "offline"));
    drive(5);
    driver.machine.vehicleId = null;
    keepPlaces(2);
    await settled();
    keepPlaces(2);
    expect(move).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2100);
    move.mockResolvedValue({});
    keepPlaces(2);
    expect(move).toHaveBeenCalledTimes(2);
    await settled();
    vi.advanceTimersByTime(60_000);
    keepPlaces(2);
    expect(move).toHaveBeenCalledTimes(2);
  });
  it("with a request that outlives the page when the page goes", () => {
    drive(5);
    savePlaces({ leaving: true });
    expect(vehiclesApi.move).toHaveBeenCalledExactlyOnceWith("id-bmw-m3-e36", expect.anything(), true);
  });
  it("and the maps show every car, live", () => {
    drive(5);
    expect(ownedSpots(useGarageStore.getState().garage)).toEqual([expect.objectContaining({ id: "id-bmw-m3-e36", x: HERE.x + 5 }), expect.objectContaining({ id: "id-chevrolet-onix", x: THERE.x })]);
  });
});

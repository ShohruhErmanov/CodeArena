import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { surfaceAt } from "@/features/world/config/streets";
import { buildOpenWorld } from "@/features/world/config/worldLayout";
import { inOldCity, surfaceKindAt } from "@/features/world/openworld/terrain";
import { dealershipSites } from "@/features/world/openworld/dealerships/site";
import { OWNED_CAR_CODES, type OwnedCarCode } from "@/three/loaders/assetRegistry";
import { ownedCarSpec } from "./config/ownedCars";
import { ownedId } from "./ownedId";
import { driver, getVehicleRuntimes, requestVehicleEntry, setOwnedCar } from "./runtime";
import { findSpawn, isClear } from "./spawnPoint";
import { enterTimeline, exitTimeline } from "./state/vehicleMachine";
import { useVehicleStore } from "./store";
import { doorClear } from "./systems/vehicleLoop";

const spec = ownedCarSpec("bmw-m2", "BMW M2");
const place = { x: 20, z: 300, yaw: 0, y: 0 };
const onRoad = (x: number, z: number) => (inOldCity(x, z) ? surfaceAt(x, z) : surfaceKindAt(x, z)) === "road";

describe("where a car is handed over", () => {
  const world = buildOpenWorld(Infinity);
  it("is a free parking place at a dealership, looking to the lane", () => {
    for (const site of dealershipSites()) {
      const spot = findSpawn(world, spec, { x: site.door[0], z: site.door[1] })!;
      expect(site.free).toContainEqual(spot);
      expect(isClear(world, spec, spot)).toBe(true);
      // Five metres straight on nothing is in the way.
      const ahead = { ...spot, x: spot.x + Math.sin(spot.yaw) * 5, z: spot.z + Math.cos(spot.yaw) * 5 };
      expect(isClear(world, spec, ahead), site.lot.id).toBe(true);
    }
  });
  it("is on a road elsewhere, in the old city as well, never on the pavement or in something", () => {
    for (const player of [{ x: 0, z: 0 }, { x: 60, z: -90 }, { x: -110, z: 70 }, { x: -280, z: 330 }, { x: 0, z: -430 }]) {
      const spot = findSpawn(world, spec, player);
      expect(spot, JSON.stringify(player)).not.toBeNull();
      expect(isClear(world, spec, spot!), JSON.stringify(player)).toBe(true);
      const bay = dealershipSites().some((s) => s.free.some((f) => f.x === spot!.x && f.z === spot!.z));
      expect(bay || onRoad(spot!.x, spot!.z), JSON.stringify(player)).toBe(true);
      expect(Math.hypot(spot!.x - player.x, spot!.z - player.z)).toBeGreaterThan(3);
    }
  }, 30_000);
  it("is never where a building or another car stands", () => {
    const site = dealershipSites()[0]!;
    const [x, z] = site.inWorld(site.inside.cars[0]!.x, site.inside.cars[0]!.z);
    expect(isClear(world, spec, { x, z, yaw: 0 })).toBe(false);
    expect(isClear(world, spec, { x: site.building.x + site.building.width / 2, z: site.building.z, yaw: 0 })).toBe(false);
  });
});

describe("getting into the own car where it was handed over", () => {
  const world = buildOpenWorld(Infinity);
  const canGetIn = (code: OwnedCarCode, at: { x: number; z: number; yaw: number }) => doorClear(setOwnedCar(code, { spec: ownedCarSpec(code, code), place: { ...at, y: 0 }, authorize: async () => null })!, world);
  afterEach(() => {
    for (const code of OWNED_CAR_CODES) setOwnedCar(code, null);
  });

  it("works between two parked cars: the door is part of the body and needs no room to swing", () => {
    expect(canGetIn("bmw-m3-e36", { x: 44.6, z: 396.6, yaw: Math.PI / 2 })).toBe(true);
  });
  it("works for every model in every parking place that counts as free", () => {
    for (const code of OWNED_CAR_CODES) {
      const model = ownedCarSpec(code, code);
      for (const bay of dealershipSites().flatMap((s) => s.free)) if (isClear(world, model, bay)) expect(canGetIn(code, bay), `${code} ${bay.x} ${bay.z}`).toBe(true);
      setOwnedCar(code, null);
    }
  });
  it("is still refused with a wall right at the driver's side", () => {
    const { building } = dealershipSites()[0]!;
    // The car's left (+X at yaw 0) is against the west wall.
    expect(canGetIn("bmw-m2", { x: building.x - building.width / 2 - 1.2, z: building.z, yaw: 0 })).toBe(false);
  });
});

describe("the own car in the world", () => {
  const initial = useVehicleStore.getState();
  beforeEach(() => {
    driver.request = null;
  });
  afterEach(() => {
    setOwnedCar("bmw-m2", null);
    driver.request = null;
    useVehicleStore.setState(initial, true);
  });
  const settle = () => vi.waitFor(async () => { await Promise.resolve(); });

  it("is there once, however often it is brought", () => {
    const before = getVehicleRuntimes().length;
    const authorize = async () => null;
    setOwnedCar("bmw-m2", { spec, place, authorize });
    setOwnedCar("bmw-m2", { spec, place: { ...place, x: 40 }, authorize });
    const own = getVehicleRuntimes().filter((v) => v.id === ownedId("bmw-m2"));
    expect(own).toHaveLength(1);
    expect(own[0]!.state.x).toBe(40);
    setOwnedCar("bmw-m2", null);
    expect(getVehicleRuntimes()).toHaveLength(before);
  });
  it("lets the driver in only when the server agrees", async () => {
    const authorize = vi.fn(async (): Promise<"notOwner" | "unconfirmed" | null> => "notOwner");
    setOwnedCar("bmw-m2", { spec, place, authorize });
    requestVehicleEntry(ownedId("bmw-m2"));
    await settle();
    expect(authorize).toHaveBeenCalledTimes(1);
    expect(driver.request).toBeNull();
    authorize.mockResolvedValue(null);
    requestVehicleEntry(ownedId("bmw-m2"));
    await vi.waitFor(() => expect(driver.request).toBe(ownedId("bmw-m2")));
  });
  it("hides the driver only while changing places, as the door is part of the body", () => {
    const [enter, exit] = [enterTimeline(spec), exitTimeline(spec)];
    expect(enter.hidden![0]).toBeLessThan(enter.duration);
    expect(exit.hidden![1]).toBeLessThan(exit.duration);
    // Seen at the wheel before the way in ends and until the way out begins.
    expect(enter.hidden![1]).toBeLessThan(enter.duration);
    expect(exit.hidden![0]).toBeGreaterThan(0);
    for (const { keys } of [enter, exit]) expect(keys.every((k) => k.door === 0)).toBe(true);
  });
});

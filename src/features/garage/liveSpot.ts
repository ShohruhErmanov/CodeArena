import type { Garage, OwnedVehicle, VehiclePlace } from "./api";

const bodies = new Map<string, Readonly<VehiclePlace>>();

/** The player's cars in the 3D world register their bodies here, so the 2D maps can follow them without loading three.js. */
export function setOwnedSource(id: string, body: Readonly<VehiclePlace> | null): void {
  if (body) bodies.set(id, body);
  else bodies.delete(id);
}

export interface OwnedSpot extends VehiclePlace {
  id: string;
  vehicle: OwnedVehicle;
}

/** The player's own cars in the city, each where it is now: live in the 3D world, else as it was last saved. */
export function ownedSpots(garage: Garage | null): OwnedSpot[] {
  return (garage?.vehicles ?? []).flatMap((vehicle) => {
    if (vehicle.status !== "ACTIVE") return [];
    const at = bodies.get(vehicle.id) ?? vehicle.place;
    return at ? [{ id: vehicle.id, vehicle, x: at.x, z: at.z, yaw: at.yaw }] : [];
  });
}

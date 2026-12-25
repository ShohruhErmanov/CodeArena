import type { VehiclePlace } from "./api";

let source: Readonly<VehiclePlace> | null = null;

/** The player's car in the 3D world registers its body here, so the 2D map can follow it without loading three.js. */
export function setOwnedSource(body: Readonly<VehiclePlace> | null): void {
  source = body;
}

/** Where the player's car is now; null while it is not in a 3D world. */
export const ownedSpot = (): VehiclePlace | null => (source ? { x: source.x, z: source.z, yaw: source.yaw } : null);

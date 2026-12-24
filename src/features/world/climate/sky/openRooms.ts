import type { Vector4 } from "three";
import { BUILDINGS_BY_ID } from "../../config/buildings";

/**
 * Writes the walls of the building whose rooms stand open in the city (one at a time, see company-interiors): the only
 * place where the player could see it rain indoors. Without one the box is empty.
 */
export function coverRooms(room: Vector4, buildingId: string | null): void {
  const building = buildingId ? BUILDINGS_BY_ID.get(buildingId) : undefined;
  if (!building) return void room.set(1, -1, 1, -1);
  const { center: [x, z], size: [w, d] } = building;
  room.set(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
}

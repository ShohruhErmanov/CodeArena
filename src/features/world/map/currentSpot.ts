import { playerSpot, type PlayerSpot } from "@/features/character/playerSpot";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";

/** In a practice office the player's coordinates are the room's own: the building's door stands for them. */
export function currentSpot(): PlayerSpot | null {
  const { insideId } = useInteriorStore.getState();
  const door = insideId ? LOCATIONS_BY_ID.get(insideId)?.point : undefined;
  return door ? { x: door[0], z: door[1], yaw: Math.PI } : playerSpot();
}

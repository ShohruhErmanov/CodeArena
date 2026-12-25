import { DISTRICTS } from "@/features/world/config/districts";
import type { MapPlace } from "@/features/world/map/places";
import { AREAS } from "@/features/world/openworld/areas";
import { openGroundAt } from "@/features/world/openworld/terrain";
import { useNavigationStore, type Waypoint } from "./store";

/** A district or an area is reached at its entry, as with fast travel; everything else where it stands. */
function entryOf(place: MapPlace): readonly [number, number] {
  if (place.kind === "district") return DISTRICTS[place.id].navigation.entryPoint;
  if (place.kind === "area") return AREAS[place.id].entry;
  return [place.x, place.z];
}

export function navigateTo(place: MapPlace): void {
  const [x, z] = entryOf(place);
  useNavigationStore.getState().setWaypoint({ x, y: openGroundAt(x, z), z, place: { kind: place.kind, id: place.id } });
}

/** Any spot of the map; `place` when it has a name of its own. */
export function navigateToPoint(x: number, z: number, place: Waypoint["place"] = { kind: "point" }): void {
  useNavigationStore.getState().setWaypoint({ x, y: openGroundAt(x, z), z, place });
}

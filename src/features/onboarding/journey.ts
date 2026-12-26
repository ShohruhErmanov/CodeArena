import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useJobsStore } from "@/features/economy/jobs";
import { useInteriorStore as useCompanyStore } from "@/features/company-interiors/store";
import { LOCATIONS_BY_ID, type AnyLocation } from "@/features/locations/registry/locations";
import { navigateToPoint } from "@/features/navigation/destination";
import { useNavigationStore, type Waypoint } from "@/features/navigation/store";
import { useVehicleStore } from "@/features/vehicles/store";
import { currentSpot } from "@/features/world/map/currentSpot";
import { useWorldStore } from "@/features/world/store/worldStore";
import type { Direction } from "./api";
import { useOnboardingStore } from "./store";

/** Where each direction begins: the console of the first HTML lesson, and the door of the Node.js Building. */
const FIRST_PLACE: Record<Direction, string> = { FRONTEND: "frontend-lesson-1", BACKEND: "nodejs-building" };

/** Null when the city has no such place (any more). */
export const destinationOf = (direction: Direction): AnyLocation | null => LOCATIONS_BY_ID.get(FIRST_PLACE[direction]) ?? null;

/** Metres from the destination that count as being there: the door is in sight and its prompt a few steps away. */
export const ARRIVAL_RADIUS = 7;
/** A car that only drives by has not arrived, km/h. */
const PASSING = 12;

const isOurs = (waypoint: Waypoint | null) => waypoint?.place.kind === "education";

function guide(direction: Direction): boolean {
  const place = destinationOf(direction);
  if (!place) return false;
  navigateToPoint(...place.point, { kind: "education", id: direction });
  return true;
}

/** The player accepts: the city's GPS leads there. False when there is no such place. */
export function setOut(direction: Direction): boolean {
  const { hide, report } = useOnboardingStore.getState();
  // First the target, so that replacing the route to the other place is not taken for switching it off.
  useOnboardingStore.setState({ target: direction, arrived: null });
  if (!guide(direction)) {
    useOnboardingStore.setState({ target: null });
    return false;
  }
  useWorldStore.getState().setViewMode("3d");
  useCameraStore.getState().setMode("explore");
  hide();
  report({ event: "DESTINATION_ACCEPTED", direction });
  return true;
}

/** Takes the journey up again after a reload or on another device. A route or a shift the player has now goes first. */
export function resume(): void {
  const { progress, target, arrived } = useOnboardingStore.getState();
  if (target || arrived || !progress?.direction) return;
  if (progress.status !== "NAVIGATION_ACTIVE" && progress.status !== "DESTINATION_SELECTED") return;
  if (!destinationOf(progress.direction)) return;
  useOnboardingStore.setState({ target: progress.direction });
  const free = useNavigationStore.getState().waypoint === null && useJobsStore.getState().shift === null;
  if (progress.status === "NAVIGATION_ACTIVE" && free) guide(progress.direction);
}

function arrive(direction: Direction): void {
  useOnboardingStore.setState({ target: null, arrived: direction });
  const { waypoint, clear } = useNavigationStore.getState();
  if (isOurs(waypoint)) clear();
  useOnboardingStore.getState().report({ event: "ARRIVED", direction });
}

/** Metres to the destination in a straight line; null where the player has no place in the city. */
export function distanceTo(direction: Direction): number | null {
  const place = destinationOf(direction);
  const at = currentSpot();
  // The rooms of a company have coordinates of their own.
  if (!place || !at || useCompanyStore.getState().floorId !== null) return null;
  return Math.hypot(at.x - place.point[0], at.z - place.point[1]);
}

/** Looks whether the player is there, whichever way they came and whether or not the route is on. */
export function lookForArrival(): void {
  const { target } = useOnboardingStore.getState();
  if (!target) return;
  const away = distanceTo(target);
  if (away !== null && away <= ARRIVAL_RADIUS && useVehicleStore.getState().speedKmh < PASSING) arrive(target);
}

/** Follows the route: its end is the arrival (a car's is at the road), anything else that takes it away is a pause. */
export function followRoute(): () => void {
  return useNavigationStore.subscribe((now, before) => {
    if (now.waypoint === before.waypoint || !isOurs(before.waypoint) || isOurs(now.waypoint)) return;
    const { target, report } = useOnboardingStore.getState();
    if (!target) return;
    if (now.status === "arrived") arrive(target);
    else report({ event: "NAVIGATION_PAUSED" });
  });
}

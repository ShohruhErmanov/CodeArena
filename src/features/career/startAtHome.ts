import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useInteriorStore as useCompanyStore } from "@/features/company-interiors/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useOwnedHomes } from "@/features/interiors/ownedHomes";
import { hasInterior } from "@/features/interiors/plans";
import { useScooterStore } from "@/features/scooter/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useWorldStore } from "@/features/world/store/worldStore";
import type { MissionCode, Tutorial } from "./api";
import { currentMission, useCareerStore } from "./store";

/** The missions played at home. */
const HOME_CHAPTER: readonly MissionCode[] = ["welcome", "visit-home", "understand-career"];

/** Whoever plays them for the first time belongs there; a replay moves nobody. */
export function beginsAtHome(tutorial: Tutorial | null): boolean {
  const mission = currentMission(tutorial);
  return mission !== null && mission.completedAt === null && HOME_CHAPTER.includes(mission.code);
}

/** The account it has been decided for: once per visit, so that nobody who goes out is brought back. */
let decided: string | null = null;

/**
 * A new player wakes up at home. Called when the city is ready: the room is then built under the loading screen. Should
 * the server answer later than that, the player goes in from the city, as through the door.
 */
export function startAtHome(): void {
  const userId = useSessionStore.getState().user?.id;
  const { tutorial } = useCareerStore.getState();
  if (!userId || !tutorial || decided === userId || useCameraStore.getState().mode !== "explore") return;
  decided = userId;
  const elsewhere = useVehicleStore.getState().phase !== "onFoot" || useScooterStore.getState().phase !== "parked" || useCompanyStore.getState().phase !== "outside";
  const home = useOwnedHomes.getState().current;
  if (!beginsAtHome(tutorial) || elsewhere || !hasInterior(home)) return;
  const { enter, begin } = useInteriorStore.getState();
  (useWorldStore.getState().cityOpen ? enter : begin)(home);
}

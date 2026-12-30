import { inputStore } from "@/features/character/input/inputStore";
import { useInteriorStore as useCompanyStore } from "@/features/company-interiors/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useScooterStore } from "@/features/scooter/store";
import { useVehicleStore } from "@/features/vehicles/store";
import { useMapWindow } from "@/features/world/map/mapWindow";
import { useWorldStore } from "@/features/world/store/worldStore";
import { currentMission, useCareerStore } from "./store";

/** The player stands in the city or a room, sees it, and nothing else asks for attention. Every window of the city pauses the input. */
const isFree = (): boolean =>
  useWorldStore.getState().cityOpen &&
  inputStore.getState().enabled &&
  useInteriorStore.getState().phase === "idle" &&
  ["outside", "inside"].includes(useCompanyStore.getState().phase) &&
  useVehicleStore.getState().phase === "onFoot" &&
  useScooterStore.getState().phase === "parked" &&
  useMapWindow.getState().phase === "closed";

/** The guide calls before every mission, once: what comes now, why, and how. Asked a few times a second. */
export function callAboutMission(): void {
  const { tutorial, view, called, open } = useCareerStore.getState();
  const mission = currentMission(tutorial);
  if (!mission || mission.state !== "AVAILABLE" || tutorial!.ready || view || called.includes(mission.code) || !isFree()) return;
  open("briefing");
}

import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useInteriorStore } from "./interiorStore";
import { hasInterior } from "./plans";
import { interiorSpot } from "./spots";
import { computerById } from "./computers/computers";
import { useComputerStore } from "./computers/computerStore";

/**
 * What E (or the prompt's button) does at a place: a computer is sat down at (which starts its practice), a building with
 * an office is entered, its exit leads out, every other location opens its panel. An office that failed to load falls back
 * to the panel.
 */
export function interact(id: string): void {
  const interiors = useInteriorStore.getState();
  if (interiors.phase !== "idle") return;
  if (computerById(id)) return useComputerStore.getState().use(id);
  if (interiorSpot(id)) interiors.leave();
  else if (hasInterior(id) && !interiors.failed) interiors.enter(id);
  else useInteractionStore.getState().open(id);
}

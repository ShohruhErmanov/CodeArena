import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useGarageStore } from "@/features/garage/store";
import { dealerSpot } from "@/features/world/openworld/dealerships/dealerSpots";
import { GUIDE } from "@/features/career/guidePlace";
import { useCareerStore } from "@/features/career/store";
import { useInteriorStore } from "./interiorStore";
import { ownsHome } from "./ownedHomes";
import { hasInterior, isHome } from "./plans";
import { interiorSpot } from "./spots";
import { computerById } from "./computers/computers";
import { useComputerStore } from "./computers/computerStore";

/**
 * What E (or the prompt's button) does at a place: a computer is sat down at (which starts its practice), a building with
 * an office is entered, the staff and the cars of a dealership open its window (features/garage), the guide on the plaza speaks, an exit leads out, every other location opens its panel. An office that failed to load falls back
 * to the panel, and a home that is not the player's shows its price there (features/housing).
 */
export function interact(id: string): void {
  const interiors = useInteriorStore.getState();
  if (interiors.phase !== "idle") return;
  const dealer = dealerSpot(id);
  if (dealer) {
    const { brand } = dealer;
    return useGarageStore.getState().open(dealer.kind === "car" ? { kind: "shop", brand, model: dealer.model } : { kind: "talk", brand, role: dealer.role, staffId: dealer.id });
  }
  if (id === GUIDE.id) return useCareerStore.getState().open("guide");
  if (computerById(id)) return useComputerStore.getState().use(id);
  if (interiorSpot(id)) interiors.leave();
  else if (hasInterior(id) && !interiors.failed && (!isHome(id) || ownsHome(id))) interiors.enter(id);
  else useInteractionStore.getState().open(id);
}

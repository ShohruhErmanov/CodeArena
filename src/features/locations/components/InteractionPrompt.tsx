import { useJobsStore } from "@/features/economy/jobs";
import { useGarageStore } from "@/features/garage/store";
import { ownedCarLabel } from "@/features/vehicles/ownedCarUrl";
import { GUIDE } from "@/features/career/guidePlace";
import { useCareerStore } from "@/features/career/store";
import { dealerSpot } from "@/features/world/openworld/dealerships/dealerSpots";
import { interact } from "@/features/interiors/interact";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { computerById } from "@/features/interiors/computers/computers";
import { isHome } from "@/features/interiors/plans";
import { interiorSpot } from "@/features/interiors/spots";
import { useInteractionStore } from "../interactions/interactionStore";
import { LOCATIONS_BY_ID } from "../registry/locations";
import { useMiniMapShown } from "@/features/navigation/miniMapShown";
import { promptPlace } from "@/features/world/map/corner";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { placeText } from "@/i18n/world";
import { requestInteract } from "@/features/character/input/inputStore";
import { hasInterior } from "@/features/company-interiors/systems/interiorState";
import { useLessonPromptText } from "@/features/frontend-city/useLessonPromptText";

/**
 * Proximity prompt: building name, one-line summary and how to enter.
 * Keyboard users press E; touch users get the Interact button in TouchControls;
 * mouse users can click "Enter". Announced politely to screen readers.
 * A computer has only its action: sitting down at it starts the practice (ComputerScreen).
 */
export function InteractionPrompt({ touch }: { touch: boolean }) {
  const t = useT();
  const nearbyId = useInteractionStore((s) => s.nearbyId);
  const besideMap = useMiniMapShown();
  const working = useJobsStore((s) => s.shift !== null);
  const dealing = useGarageStore((s) => s.view !== null);
  const talking = useCareerStore((s) => s.view !== null);
  const guide = nearbyId === GUIDE.id;
  const panelOpen = useInteractionStore((s) => s.openId !== null) || dealing || talking;
  const location = nearbyId ? LOCATIONS_BY_ID.get(nearbyId) : undefined;
  const spot = nearbyId ? interiorSpot(nearbyId) : undefined;
  const dealer = nearbyId ? dealerSpot(nearbyId) : undefined;
  const computer = nearbyId ? computerById(nearbyId) : undefined;
  const moving = useInteriorStore((s) => s.phase !== "idle");
  const lessonText = useLessonPromptText(location?.lessonNumber ?? null);
  const name = guide ? t("career.guide.name") : dealer ? (dealer.kind === "car" ? ownedCarLabel(dealer.model) : t(`garage.roles.${dealer.role}`)) : computer ? t("world.computer.tap") : spot ? t(`world.interior.${spot.kind}.name`) : (lessonText?.name ?? (location ? placeText(t, location.id, "name", location.name) : ""));
  const summary = guide
    ? t("career.guide.summary")
    : dealer
    ? (dealer.kind === "car" ? t("garage.spot.carSummary") : t("garage.spot.staffSummary", { brand: t(`garage.brands.${dealer.brand}`) }))
    : spot
    ? t(isHome(spot.interiorId) ? "world.interior.homeExit.summary" : `world.interior.${spot.kind}.summary`)
    : (lessonText?.summary ?? (location ? placeText(t, location.id, "summary", location.summary) : ""));

  return (
    <div
      aria-live="polite"
      className={cn("pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4", promptPlace(touch, besideMap, working))}
    >
      {nearbyId && (location || spot || computer || dealer || guide) && !panelOpen && !moving && (
        <div className="pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md">
          {(touch || !computer) && (
            <div className="min-w-0">
              <p className="font-display text-base leading-tight font-semibold tracking-wide">{name}</p>
              {summary && <p className="truncate text-sm text-muted">{summary}</p>}
            </div>
          )}
          {touch ? (
            !computer && <span className="shrink-0 text-sm text-muted">{t("world.prompt.tapHand")}</span>
          ) : (
            <button
              type="button"
              // A building with rooms is entered through its door, which the simulation handles like the E key.
              onClick={() => (hasInterior(nearbyId) ? requestInteract() : interact(nearbyId))}
              className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70"
            >
              <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-xs">E</kbd>
              {guide ? t("career.guide.talk") : dealer ? t(dealer.kind === "car" ? "garage.spot.look" : "garage.spot.talk") : computer ? t("world.computer.use") : spot ? t(`world.interior.${spot.kind}.action`) : t("world.prompt.enter")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

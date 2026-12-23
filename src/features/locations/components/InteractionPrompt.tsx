import { interact } from "@/features/interiors/interact";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { computerById } from "@/features/interiors/computers/computers";
import { interiorSpot } from "@/features/interiors/spots";
import { useInteractionStore } from "../interactions/interactionStore";
import { LOCATIONS_BY_ID } from "../registry/locations";
import { useT } from "@/i18n";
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
  const panelOpen = useInteractionStore((s) => s.openId !== null);
  const location = nearbyId ? LOCATIONS_BY_ID.get(nearbyId) : undefined;
  const spot = nearbyId ? interiorSpot(nearbyId) : undefined;
  const computer = nearbyId ? computerById(nearbyId) : undefined;
  const moving = useInteriorStore((s) => s.phase !== "idle");
  const lessonText = useLessonPromptText(location?.lessonNumber ?? null);
  const name = computer ? t("world.computer.tap") : spot ? t(`world.interior.${spot.kind}.name`) : (lessonText?.name ?? (location ? placeText(t, location.id, "name", location.name) : ""));
  const summary = spot
    ? t(`world.interior.${spot.kind}.summary`)
    : (lessonText?.summary ?? (location ? placeText(t, location.id, "summary", location.summary) : ""));

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center px-4 md:top-auto md:bottom-8"
    >
      {nearbyId && (location || spot || computer) && !panelOpen && !moving && (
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
<<<<<<< HEAD
              onClick={() => interact(nearbyId)}
=======
              // A building with rooms is entered through its door, which the simulation handles like the E key.
              onClick={() => (hasInterior(location.id) ? requestInteract() : open(location.id))}
>>>>>>> 41dbbd60eda71d35e5d3458c84d02d0b00788018
              className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70"
            >
              <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-xs">E</kbd>
              {computer ? t("world.computer.use") : spot ? t(`world.interior.${spot.kind}.action`) : t("world.prompt.enter")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

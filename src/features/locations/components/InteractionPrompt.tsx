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
 */
export function InteractionPrompt({ touch }: { touch: boolean }) {
  const t = useT();
  const nearbyId = useInteractionStore((s) => s.nearbyId);
  const panelOpen = useInteractionStore((s) => s.openId !== null);
  const open = useInteractionStore((s) => s.open);
  const location = nearbyId ? LOCATIONS_BY_ID.get(nearbyId) : undefined;
  const lessonText = useLessonPromptText(location?.lessonNumber ?? null);
  const name = lessonText?.name ?? (location ? placeText(t, location.id, "name", location.name) : "");
  const summary = lessonText?.summary ?? (location ? placeText(t, location.id, "summary", location.summary) : "");

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center px-4 md:top-auto md:bottom-8"
    >
      {location && !panelOpen && (
        <div className="pointer-events-auto flex max-w-md items-center gap-4 rounded-xl border border-line bg-surface px-4 py-3 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md">
          <div className="min-w-0">
            <p className="font-display text-base leading-tight font-semibold tracking-wide">{name}</p>
            <p className="truncate text-sm text-muted">{summary}</p>
          </div>
          {touch ? (
            <span className="shrink-0 text-sm text-muted">{t("world.prompt.tapHand")}</span>
          ) : (
            <button
              type="button"
              // A building with rooms is entered through its door, which the simulation handles like the E key.
              onClick={() => (hasInterior(location.id) ? requestInteract() : open(location.id))}
              className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70"
            >
              <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-xs">E</kbd>
              {t("world.prompt.enter")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

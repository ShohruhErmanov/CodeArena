import { Check, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OUTFIT_ORDER, OUTFITS, SKIN_TONE_ORDER, SKIN_TONES } from "@/features/avatar/customization/appearance";
import { useAvatarStore } from "@/features/avatar/stores/avatarStore";
import { DISTRICTS } from "@/features/world/config/districts";
import { cn } from "@/lib/utils";
import { useInteractionStore } from "../interactions/interactionStore";
import { LOCATIONS_BY_ID, type InteractiveLocation } from "../registry/locations";

/** Mirrors the seven seeded ranks (backend/prisma/seed-data/ranks.ts). */
const CAREER_LADDER = ["Intern", "Junior", "Middle", "Senior", "Tech Lead", "Principal Engineer", "Distinguished Engineer"] as const;

function AvatarCustomizer() {
  const appearance = useAvatarStore((s) => s.appearance);
  const setOutfit = useAvatarStore((s) => s.setOutfit);
  const setSkinTone = useAvatarStore((s) => s.setSkinTone);
  return (
    <section aria-labelledby="avatar-heading" className="mt-5">
      <h3 id="avatar-heading" className="text-sm font-semibold">
        Your developer
      </h3>
      <p className="mt-1 text-sm text-muted">Changes apply instantly. Signed in, they are saved to your profile; otherwise on this device.</p>
      <fieldset className="mt-3">
        <legend className="mb-2 text-sm text-muted">Outfit</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {OUTFIT_ORDER.map((id) => {
            const outfit = OUTFITS[id];
            const selected = appearance.outfit === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => setOutfit(id)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                  selected ? "border-primary bg-primary/15" : "border-line hover:border-line-strong",
                )}
              >
                <span aria-hidden="true" className="flex">
                  <span className="size-3.5 rounded-full border border-white/20" style={{ background: outfit.colors.hoodie }} />
                  <span className="-ml-1 size-3.5 rounded-full border border-white/20" style={{ background: outfit.colors.accent }} />
                </span>
                {outfit.label}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm text-muted">Skin tone</legend>
        <div className="flex gap-2">
          {SKIN_TONE_ORDER.map((id, index) => {
            const selected = appearance.skinTone === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                aria-label={`Skin tone ${index + 1}`}
                onClick={() => setSkinTone(id)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border-2",
                  selected ? "border-primary" : "border-transparent hover:border-line-strong",
                )}
                style={{ background: SKIN_TONES[id] }}
              >
                {selected && <Check aria-hidden="true" className="size-4 text-background" />}
              </button>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}

function PanelBody({ location }: { location: InteractiveLocation }) {
  const district = DISTRICTS[location.districtId];
  return (
    <>
      <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-foreground/85">{location.description}</p>

      {location.panel === "developer-tower" && (
        <>
          <AvatarCustomizer />
          <section aria-labelledby="career-heading" className="mt-6">
            <h3 id="career-heading" className="text-sm font-semibold">
              Career ladder
            </h3>
            <p className="mt-1 text-sm text-muted">
              Sign in to see your rank and its checklist. Promotions open once projects and XP can be earned.
            </p>
            <ol className="mt-3 flex flex-wrap gap-2 text-sm">
              {CAREER_LADDER.map((rank) => (
                <li key={rank} className="rounded-md border border-line px-2.5 py-1 text-muted">
                  {rank}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      {location.panel !== "developer-tower" && (
        <section aria-labelledby="features-heading" className="mt-5">
          <h3 id="features-heading" className="text-sm font-semibold">
            {location.panel === "preview" ? "Planned here" : "What happens here"}
          </h3>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {location.features.map((feature) => (
              <li key={feature} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                {feature}
              </li>
            ))}
          </ul>
          {location.panel === "preview" && (
            <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
              {district.name} opens in Phase {location.plannedPhase}. The building is a placeholder until then.
            </p>
          )}
          {location.panel === "district-info" && (
            <p className="mt-4 text-sm text-muted">Projects and labs in this building connect to the learning system in a later phase.</p>
          )}
        </section>
      )}
    </>
  );
}

/**
 * Modal 2D interface for the building the player entered. Movement input is
 * paused while it is open (interactionStore.open). Escape, the close button or
 * a backdrop click closes it; focus moves into the dialog and back afterwards.
 */
export function LocationPanel() {
  const openId = useInteractionStore((s) => s.openId);
  const close = useInteractionStore((s) => s.close);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const location = openId ? LOCATIONS_BY_ID.get(openId) : undefined;

  useEffect(() => {
    if (!location) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [location, close]);

  if (!location) return null;
  const district = DISTRICTS[location.districtId];

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-background/55 p-3 backdrop-blur-[2px] sm:items-center" onClick={close}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-line bg-surface-solid p-5 shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-display text-2xl leading-tight font-semibold tracking-wide">
              {location.name}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted">
              {district.name}
              <Badge tone={location.panel === "preview" ? "warning" : "success"}>
                {location.panel === "preview" ? `Phase ${location.plannedPhase}` : "Open"}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={close} aria-label="Close">
            <X />
          </Button>
        </div>
        <PanelBody location={location} />
        <div className="mt-6 flex justify-end">
          <Button variant="secondary" onClick={close}>
            Back to the city
          </Button>
        </div>
      </div>
    </div>
  );
}

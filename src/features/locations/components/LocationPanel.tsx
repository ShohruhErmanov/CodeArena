import { Check, X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OUTFIT_ORDER, OUTFITS, SKIN_TONE_ORDER, SKIN_TONES } from "@/features/avatar/customization/appearance";
import { useAvatarStore } from "@/features/avatar/stores/avatarStore";
import { cn } from "@/lib/utils";
import { useInteractionStore } from "../interactions/interactionStore";
import { LOCATIONS_BY_ID, type InteractiveLocation } from "../registry/locations";
import { useT } from "@/i18n";
import { districtName, placeFeatures, placeText } from "@/i18n/world";

/** Mirrors the seven seeded ranks (backend/prisma/seed-data/ranks.ts). */
const CAREER_LADDER = ["INTERN", "JUNIOR", "MIDDLE", "SENIOR", "TECH_LEAD", "PRINCIPAL", "DISTINGUISHED"] as const;

function AvatarCustomizer() {
  const t = useT();
  const appearance = useAvatarStore((s) => s.appearance);
  const setOutfit = useAvatarStore((s) => s.setOutfit);
  const setSkinTone = useAvatarStore((s) => s.setSkinTone);
  return (
    <section aria-labelledby="avatar-heading" className="mt-5">
      <h3 id="avatar-heading" className="text-sm font-semibold">
        {t("world.panel.yourDeveloper")}
      </h3>
      <p className="mt-1 text-sm text-muted">{t("world.panel.appearanceHint")}</p>
      <fieldset className="mt-3">
        <legend className="mb-2 text-sm text-muted">{t("world.panel.outfit")}</legend>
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
                {t(`world.outfits.${id}`)}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm text-muted">{t("world.panel.skinTone")}</legend>
        <div className="flex gap-2">
          {SKIN_TONE_ORDER.map((id, index) => {
            const selected = appearance.skinTone === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                aria-label={t("world.panel.skinToneN", { n: index + 1 })}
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
  const t = useT();
  return (
    <>
      <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-foreground/85">{placeText(t, location.id, "description", location.description)}</p>

      {location.panel === "developer-tower" && (
        <>
          <AvatarCustomizer />
          <section aria-labelledby="career-heading" className="mt-6">
            <h3 id="career-heading" className="text-sm font-semibold">
              {t("world.panel.careerLadder")}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {t("world.panel.careerHint")}
            </p>
            <ol className="mt-3 flex flex-wrap gap-2 text-sm">
              {CAREER_LADDER.map((rank) => (
                <li key={rank} className="rounded-md border border-line px-2.5 py-1 text-muted">
                  {t(`content.ladder.${rank}`)}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      {location.panel !== "developer-tower" && (
        <section aria-labelledby="features-heading" className="mt-5">
          <h3 id="features-heading" className="text-sm font-semibold">
            {location.panel === "preview" ? t("world.panel.plannedHere") : t("world.panel.whatHappensHere")}
          </h3>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {placeFeatures(t, location.id, location.features).map((feature) => (
              <li key={feature} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                {feature}
              </li>
            ))}
          </ul>
          {location.panel === "preview" && (
            <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
              {t("world.panel.opensInPhase", { district: districtName(t, location.districtId), phase: location.plannedPhase ?? 0 })}
            </p>
          )}
          {location.panel === "district-info" && (
            <p className="mt-4 text-sm text-muted">{t("world.panel.laterPhase")}</p>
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
  const t = useT();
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
              {placeText(t, location.id, "name", location.name)}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted">
              {districtName(t, location.districtId)}
              <Badge tone={location.panel === "preview" ? "warning" : "success"}>
                {location.panel === "preview" ? t("world.phase", { phase: location.plannedPhase ?? 0 }) : t("world.open")}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={close} aria-label={t("common.close")}>
            <X />
          </Button>
        </div>
        <PanelBody location={location} />
        <div className="mt-6 flex justify-end">
          <Button variant="secondary" onClick={close}>
            {t("world.panel.backToCity")}
          </Button>
        </div>
      </div>
    </div>
  );
}

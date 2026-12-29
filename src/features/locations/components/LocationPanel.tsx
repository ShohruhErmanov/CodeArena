import { CarFront, DoorOpen, X } from "lucide-react";
import { lazy, Suspense, useEffect, useId, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AvatarCustomizer } from "@/features/avatar/components/AvatarCustomizer";
import { isVenue } from "@/features/economy/venues";
import { useGarageStore } from "@/features/garage/store";
import { cn } from "@/lib/utils";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { ownsHome } from "@/features/interiors/ownedHomes";
import { hasInterior, isHome } from "@/features/interiors/plans";
import { useInteractionStore } from "../interactions/interactionStore";
import { LessonPanel } from "@/features/frontend-city/components/LessonPanel";
import { useSelectionStore } from "@/features/frontend-city/selectionStore";
import { LOCATIONS_BY_ID, type AnyLocation } from "../registry/locations";
import { TenantNote } from "@/features/companies/parts";
import { useInteriorStore as useCompanyInteriorStore } from "@/features/company-interiors/store";
import { InteriorRetry } from "@/features/company-interiors/components/InteriorRetry";
import { PracticePanel } from "./PracticePanel";
import { useT } from "@/i18n";
import { lotOf, type DealershipId } from "@/features/world/openworld/dealerships/lots";
import { areaName, districtName, placeFeatures, placeText } from "@/i18n/world";

const VenuePanel = lazy(() => import("@/features/economy/components/VenuePanel"));
const HomePanel = lazy(() => import("@/features/housing/components/HomePanel"));

/** Mirrors the seven seeded ranks (backend/prisma/seed-data/ranks.ts). */
const CAREER_LADDER = ["INTERN", "JUNIOR", "MIDDLE", "SENIOR", "TECH_LEAD", "PRINCIPAL", "DISTINGUISHED"] as const;

function visitShop(id: string): void {
  useInteractionStore.getState().close();
  useGarageStore.getState().open({ kind: "shop", brand: lotOf(id as DealershipId).brand, model: null });
}

function PanelBody({ location }: { location: AnyLocation }) {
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

      {location.panel === "practice" && location.practiceTrack && <PracticePanel track={location.practiceTrack} />}

      {location.panel === "home" && isHome(location.id) && (
        <Suspense fallback={null}>
          <HomePanel id={location.id} />
        </Suspense>
      )}

      {location.panel === "venue" && isVenue(location.id) && (
        <Suspense fallback={null}>
          <VenuePanel venue={location.id} />
        </Suspense>
      )}

      {location.panel !== "developer-tower" && location.panel !== "venue" && (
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
          {location.panel === "preview" && location.districtId && (
            <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
              {t("world.panel.opensInPhase", { district: districtName(t, location.districtId), phase: location.plannedPhase ?? 0 })}
            </p>
          )}
          {location.panel === "dealership" && (
            <>
              <p className="mt-4 text-sm text-muted">{t("world.panel.dealershipNote")}</p>
              <Button className="mt-4" onClick={() => visitShop(location.id)}>
                <CarFront /> {t("garage.talk.view")}
              </Button>
            </>
          )}
          <TenantNote buildingId={location.id} className="mt-4" />
          {location.panel === "district-info" && location.districtId !== "company" && (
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
  const insideId = useInteriorStore((s) => s.insideId);
  const enter = useInteriorStore((s) => s.enter);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const location = openId ? LOCATIONS_BY_ID.get(openId) : undefined;
  const indoors = useCompanyInteriorStore((s) => s.phase === "inside");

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
  const practice = location.panel === "practice-lesson" && location.lessonNumber !== undefined;
  const office = insideId === null && hasInterior(location.id) ? location.id : null;
  const closeLesson = () => {
    useSelectionStore.getState().select(null);
    close();
  };

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-background/55 p-3 backdrop-blur-[2px] sm:items-center" onClick={close}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          "max-h-[88dvh] w-full overflow-y-auto rounded-xl border border-line bg-surface-solid p-5 shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none",
          location.panel === "developer-tower" ? "max-w-3xl" : "max-w-xl",
        )}
      >
        {practice ? (
          <LessonPanel lessonNumber={location.lessonNumber!} titleId={titleId} onClose={closeLesson} closeLabel={t("world.panel.backToCity")} />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id={titleId} className="font-display text-2xl leading-tight font-semibold tracking-wide">
                  {placeText(t, location.id, "name", location.name)}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted">
                  {location.areaId ? areaName(t, location.areaId) : districtName(t, location.districtId)}
                  {location.panel !== "dealership" && (
                    <Badge tone={location.panel === "preview" ? "warning" : "success"}>
                      {location.panel === "preview" ? t("world.phase", { phase: location.plannedPhase ?? 0 }) : t("world.open")}
                    </Badge>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={close} aria-label={t("common.close")}>
                <X />
              </Button>
            </div>
            <InteriorRetry id={location.id} onRetry={close} />
            <PanelBody location={location} />
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {office && (
                <Button variant="secondary" onClick={() => enter(office)}>
                  <DoorOpen aria-hidden="true" />
                  {t(!isHome(office) ? "world.interior.enterOffice" : ownsHome(office) ? "housing.enter" : "housing.lookAround")}
                </Button>
              )}
              <Button variant="secondary" onClick={close}>
                {insideId ? t("world.interior.backToOffice") : t(indoors ? "interiors.panel.back" : "world.panel.backToCity")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

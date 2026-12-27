import { Box, CarFront, Compass, Footprints, Map as MapIcon, Moon, Navigation, Orbit, Sun, Sunset, Warehouse, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { BrandMark } from "@/components/layout/BrandMark";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { LocationNav } from "@/components/layout/LocationNav";
import { AccountArea, PageLinks } from "@/components/layout/TopNav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCareerStore } from "@/features/career/store";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { TenantNote } from "@/features/companies/parts";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { developerApi } from "@/features/developer/api";
import { useCatalogStore } from "@/features/frontend-city/catalogStore";
import { LessonDialog } from "@/features/frontend-city/components/FrontendMap";
import { useSelectionStore } from "@/features/frontend-city/selectionStore";
import { ownedSpots, type OwnedSpot } from "@/features/garage/liveSpot";
import { useGarageStore } from "@/features/garage/store";
import { AREA_LOCATIONS, LOCATIONS, LOCATIONS_BY_ID, type AnyLocation } from "@/features/locations/registry/locations";
import { RouteButton, RoutePanel } from "@/features/navigation/components/RoutePanel";
import { navigateToPoint } from "@/features/navigation/destination";
import { live as liveRoute } from "@/features/navigation/live";
import { useNavigationStore } from "@/features/navigation/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { ownedId } from "@/features/vehicles/ownedId";
import { useVehicleStore } from "@/features/vehicles/store";
import { useI18n, useT } from "@/i18n";
import { areaDescription, areaName, districtDescription, districtName, placeText } from "@/i18n/world";
import { cn } from "@/lib/utils";
import { useCityLight } from "@/three/lighting/lightingConfig";
import { DISTRICT_ORDER, DISTRICTS, type DistrictId } from "../config/districts";
import { accentColor } from "../config/mapStyle";
import type { QualitySetting } from "../config/quality";
import { AREA_ORDER, areaLabelAt, type AreaId } from "../openworld/areas";
import { useDistrictStore } from "../store/districtStore";
import { isRendererUnavailable, useWorldStore } from "../store/worldStore";
import { MapCanvas } from "./MapCanvas";
import { currentSpot } from "./currentSpot";
import { PLACE_ICONS, type MapPlace } from "./places";

const QUALITY_OPTIONS: readonly QualitySetting[] = ["auto", "ultra", "high", "medium", "low"];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-white/10 px-4 py-4">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

/** XP to spend and the Practice progress, both as the server reports them. */
function PlayerProgress() {
  const { t, number } = useI18n();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const progress = useCatalogStore((s) => s.catalog?.progress);
  const [xp, setXp] = useState<number | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    // Without the API the map stays usable; the figure is then left out.
    developerApi.profile().then(
      (profile) => current && setXp(profile.xpBalance),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [signedIn]);
  if (!signedIn || (xp === null && !progress)) return null;
  return (
    <div className="border-t border-white/10 px-4 py-3 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        {progress && <span className="text-foreground/80">{t("world.map.progress", { completed: number(progress.completed), total: number(progress.total) })}</span>}
        {xp !== null && <span className="ml-auto font-display font-semibold">{t("garage.balance", { value: number(xp) })}</span>}
      </div>
      {progress && progress.total > 0 && (
        <progress value={progress.completed} max={progress.total} aria-label={t("common.nav.practice")} className="mt-2 block h-1.5 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-white/10 [&::-webkit-progress-value]:bg-primary" />
      )}
    </div>
  );
}

/** Walk/tour camera, 2D view, sky and graphics quality. Changing the view closes the map to show it. */
function ViewControls({ onClose }: { onClose: () => void }) {
  const t = useT();
  const in3D = useWorldStore((s) => s.viewMode === "3d");
  const setViewMode = useWorldStore((s) => s.setViewMode);
  const { mode, cycle } = useCityLight();
  const LightIcon = { day: Sun, golden: Sunset, night: Moon }[mode];
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const setQualitySetting = useWorldStore((s) => s.setQualitySetting);
  const exploring = useCameraStore((s) => s.mode === "explore");
  const setCameraMode = useCameraStore((s) => s.setMode);
  const miniMap = useNavigationStore((s) => s.miniMap);
  const setPrefs = useNavigationStore((s) => s.setPrefs);
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  return (
    <div className="mt-2 grid gap-2">
      <div className="flex gap-1.5">
        {in3D && (
          <Button
            variant="secondary"
            className="flex-1 gap-1.5 px-2"
            onClick={() => {
              setCameraMode(exploring ? "tour" : "explore");
              onClose();
            }}
            aria-label={exploring ? t("common.nav.toTour") : t("common.nav.toWalk")}
          >
            {exploring ? <Orbit /> : <Footprints />}
            {exploring ? t("common.nav.tour") : t("common.nav.walk")}
          </Button>
        )}
        <Button
          variant="secondary"
          className="flex-1 gap-1.5 px-2"
          onClick={() => {
            setViewMode(in3D ? "2d" : "3d");
            onClose();
          }}
          aria-pressed={!in3D}
        >
          {in3D ? <MapIcon /> : <Box />}
          {in3D ? t("common.nav.map2d") : t("common.nav.world3d")}
        </Button>
        {in3D && (
          <Button variant="secondary" size="icon" onClick={cycle} title={t(`common.nav.sky.${mode}`)} aria-label={t(`common.nav.sky.${mode}`)}>
            <LightIcon />
          </Button>
        )}
      </div>
      {in3D && (
        <label className="flex items-center justify-between gap-2 text-sm text-muted">
          {t("common.nav.graphics")}
          <select
            value={qualitySetting}
            onChange={(event) => setQualitySetting(event.target.value as QualitySetting)}
            className="h-8 rounded-md border border-line bg-surface-raised px-2 text-sm text-foreground hover:border-line-strong"
          >
            {QUALITY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {t(`common.nav.quality.${option}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      {in3D && (
        <label className="flex items-center justify-between gap-2 text-sm text-muted">
          {t("navigation.miniMap")}
          <input type="checkbox" checked={miniMap} onChange={(event) => setPrefs({ miniMap: event.target.checked })} className="size-4 accent-primary" />
        </label>
      )}
      {signedIn && (
        <Button
          variant="secondary"
          onClick={() => {
            onClose();
            // Once this window has given the player's input back, as with the garage.
            setTimeout(() => useCareerStore.getState().open("missions"));
          }}
        >
          <Compass /> {t("career.tutorial.open")}
        </Button>
      )}
    </div>
  );
}

/** The chosen place, and the way there: the city's own fast travel, to the building's door or the district's entry. */
function PlaceCard({ place, onTravel }: { place: Exclude<MapPlace, { kind: "area" | "vehicle" }>; onTravel: (districtId: DistrictId, locationId?: string) => void }) {
  const t = useT();
  const no3D = useWorldStore((s) => isRendererUnavailable(s.rendererStatus));
  const driving = useVehicleStore((s) => s.phase !== "onFoot");
  const location = place.kind === "location" ? LOCATIONS_BY_ID.get(place.id) : undefined;
  const districtId = place.kind === "district" ? place.id : location?.districtId;
  if (!districtId) return null;
  const district = DISTRICTS[districtId];
  const name = location ? placeText(t, location.id, "name", location.name) : districtName(t, districtId);
  const phase = location ? location.plannedPhase : district.plannedPhase;
  const obstacle = no3D ? t("world.map.no3D") : driving ? t("world.map.driving") : null;
  return (
    <section aria-live="polite" className="border-l-2 bg-white/[0.04] px-4 py-4" style={{ borderColor: accentColor(district) }}>
      {location && <p className="text-xs text-muted">{districtName(t, districtId)}</p>}
      <h3 className="font-display text-xl leading-tight font-semibold tracking-wide">{name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-foreground/85">
        {location ? placeText(t, location.id, "description", location.description) : districtDescription(t, districtId)}
      </p>
      {location && <TenantNote buildingId={location.id} className="mt-3" />}
      {phase !== undefined && (
        <p className="mt-2">
          <Badge tone="warning">{t("world.phase", { phase })}</Badge>
        </p>
      )}
      <Button className="mt-3 h-auto min-h-9 w-full py-1.5 whitespace-normal" disabled={obstacle !== null} onClick={() => onTravel(districtId, location?.id)}>
        <Navigation /> {t("world.map.travelTo", { name })}
      </Button>
      {obstacle && <p className="mt-2 text-sm text-muted">{obstacle}</p>}
    </section>
  );
}

/** A part of the open world around the city, or a place in it. */
function AreaCard({ id, placeId, onTravel }: { id: AreaId; placeId?: string; onTravel: (id: AreaId, placeId?: string) => void }) {
  const t = useT();
  const place = AREA_LOCATIONS.find((l) => l.id === placeId);
  const name = place ? placeText(t, place.id, "name", place.name) : areaName(t, id);
  const no3D = useWorldStore((s) => isRendererUnavailable(s.rendererStatus));
  const driving = useVehicleStore((s) => s.phase !== "onFoot");
  const obstacle = no3D ? t("world.map.no3D") : driving ? t("world.map.driving") : null;
  return (
    <section aria-live="polite" className="border-l-2 border-success bg-white/[0.04] px-4 py-4">
      {place && <p className="text-xs text-muted">{areaName(t, id)}</p>}
      <h3 className="font-display text-xl leading-tight font-semibold tracking-wide">{name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-foreground/85">{place ? placeText(t, place.id, "description", place.description) : areaDescription(t, id)}</p>
      <Button className="mt-3 h-auto min-h-9 w-full py-1.5 whitespace-normal" disabled={obstacle !== null} onClick={() => onTravel(id, place?.id)}>
        <Navigation /> {t("world.map.travelTo", { name })}
      </Button>
      {obstacle && <p className="mt-2 text-sm text-muted">{obstacle}</p>}
    </section>
  );
}

/** One of the player's cars: what it is, and since when it has stood where it is. */
function VehicleCard({ car: { vehicle } }: { car: OwnedSpot }) {
  const { t, dateTime } = useI18n();
  const driven = useVehicleStore((s) => s.vehicleId === ownedId(vehicle.model.code));
  return (
    <section aria-live="polite" className="border-l-2 border-accent bg-white/[0.04] px-4 py-4">
      <p className="text-xs text-muted">{t(`garage.brands.${vehicle.model.brand}`)}</p>
      <h3 className="font-display text-xl leading-tight font-semibold tracking-wide">{vehicle.model.name}</h3>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">{t("garage.garage.plate")}</dt>
        <dd className="font-mono">{vehicle.plate}</dd>
        <dt className="text-muted">{t("garage.garage.status")}</dt>
        <dd>{t(driven ? "garage.map.driven" : "garage.map.parked")}</dd>
        <dt className="text-muted">{t("garage.map.saved")}</dt>
        <dd>{dateTime(vehicle.updatedAt)}</dd>
      </dl>
    </section>
  );
}

/** The player's own vehicles: where those in the city are, and which are stored. Only their owner gets this list. */
function MyVehicles({ cars, selected, onSelect, onManage }: { cars: readonly OwnedSpot[]; selected: MapPlace | null; onSelect: (place: MapPlace) => void; onManage: () => void }) {
  const t = useT();
  const vehicles = useGarageStore((s) => s.garage?.vehicles);
  if (!vehicles || vehicles.length === 0) return null;
  return (
    <Section title={t("garage.map.title")}>
      <ul className="-mx-2">
        {vehicles.map((v) => {
          const out = cars.find((c) => c.id === v.id);
          const chosen = selected?.kind === "vehicle" && selected.id === v.id;
          const row = (
            <>
              <CarFront aria-hidden="true" className={cn("size-4 shrink-0", out ? "text-accent" : "text-muted")} />
              <span className="min-w-0 flex-1 truncate">{v.model.name}</span>
              <span className={cn("text-xs", out ? "text-accent" : "text-muted")}>{out ? t("garage.map.locate") : t("garage.garage.stored")}</span>
            </>
          );
          return (
            <li key={v.id}>
              {out ? (
                <button type="button" aria-pressed={chosen} className={cn(ROW, chosen && "bg-primary/20")} onClick={() => onSelect({ kind: "vehicle", id: v.id, x: out.x, z: out.z })}>{row}</button>
              ) : (
                <p className={cn(ROW, "text-foreground/85 hover:bg-transparent")}>{row}</p>
              )}
            </li>
          );
        })}
      </ul>
      <Button variant="secondary" className="mt-3 w-full" onClick={onManage}>
        <Warehouse /> {t("garage.map.manage")}
      </Button>
    </Section>
  );
}

const ROW = "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-white/5";

/** The places of a district or an area, under its name. */
function PlaceRows({ places, colour, selected, onSelect }: { places: readonly AnyLocation[]; colour: string; selected: MapPlace | null; onSelect: (place: MapPlace) => void }) {
  const t = useT();
  if (places.length === 0) return null;
  return (
    <ul>
      {places.map((l) => {
        const Icon = PLACE_ICONS[l.panel];
        const chosen = selected?.kind === "location" && selected.id === l.id;
        return (
          <li key={l.id}>
            <button
              type="button"
              className={cn(ROW, "text-foreground/85", chosen && "bg-primary/20 text-foreground")}
              aria-pressed={chosen}
              onClick={() => onSelect({ kind: "location", id: l.id, x: l.point[0], z: l.point[1] })}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" style={{ color: colour }} />
              {placeText(t, l.id, "name", l.name)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PlaceList({ selected, onSelect }: { selected: MapPlace | null; onSelect: (place: MapPlace) => void }) {
  const t = useT();
  const currentId = useDistrictStore((s) => s.currentId);
  const currentArea = useDistrictStore((s) => s.areaId);
  return (
    <ul className="-mx-2 grid gap-2">
      {DISTRICT_ORDER.map((id) => {
        const district = DISTRICTS[id];
        const active = selected?.kind === "district" && selected.id === id;
        return (
          <li key={id}>
            <button
              type="button"
              className={cn(ROW, "font-semibold", active && "bg-primary/20")}
              aria-pressed={active}
              aria-current={id === currentId ? "location" : undefined}
              onClick={() => onSelect({ kind: "district", id, x: district.position[0], z: district.position[1] })}
            >
              <span className="min-w-0 flex-1">{districtName(t, id)}</span>
              {id === currentId && <span className="text-xs font-normal text-primary">{t("world.map.you")}</span>}
            </button>
            <PlaceRows places={LOCATIONS.filter((l) => l.districtId === id)} colour={accentColor(district)} selected={selected} onSelect={onSelect} />
          </li>
        );
      })}
      {AREA_ORDER.map((id) => {
        const active = selected?.kind === "area" && selected.id === id;
        const [x, z] = areaLabelAt(id);
        return (
          <li key={id}>
            <button type="button" className={cn(ROW, "font-semibold", active && "bg-primary/20")} aria-pressed={active} aria-current={id === currentArea ? "location" : undefined} onClick={() => onSelect({ kind: "area", id, x, z })}>
              <span className="min-w-0 flex-1">{areaName(t, id)}</span>
              {id === currentArea && <span className="text-xs font-normal text-primary">{t("world.map.you")}</span>}
            </button>
            <PlaceRows places={AREA_LOCATIONS.filter((l) => l.areaId === id)} colour="var(--success)" selected={selected} onSelect={onSelect} />
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The full-screen city map: the plan with every registered place, the city's fast travel, and the controls that the
 * header has on the other pages. The 3D city stays mounted behind it, with the player's input off, so closing returns
 * to exactly where the player was. `open` turns false first, for the closing animation; the parent then unmounts it.
 */
export default function WorldMap({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<MapPlace | null>(null);
  const [lesson, setLesson] = useState<number | null>(null);
  const [player, setPlayer] = useState(currentSpot);
  const [passed, setPassed] = useState(liveRoute.along);
  const waypoint = useNavigationStore((s) => s.waypoint);
  const route = useNavigationStore((s) => s.route);
  const garage = useGarageStore((s) => s.garage);
  const [cars, setCars] = useState(() => ownedSpots(garage));
  // One that has just come out or gone to the garage shows at once, not with the next look.
  const [known, setKnown] = useState(garage);
  if (known !== garage) {
    setKnown(garage);
    setCars(ownedSpots(garage));
  }
  const canTour = useWorldStore((s) => !isRendererUnavailable(s.rendererStatus));

  const openLesson = useCallback((number: number) => {
    useSelectionStore.getState().select(null);
    setLesson(number);
  }, []);
  const closeLesson = useCallback(() => setLesson(null), []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    // Something else (a door's transition) may have paused the input already; then it is not ours to resume.
    const ours = inputStore.getState().enabled;
    if (ours) setInputEnabled(false);
    // A car may still be rolling.
    const timer = setInterval(() => {
      setPlayer(currentSpot());
      setCars(ownedSpots(useGarageStore.getState().garage));
      setPassed(liveRoute.along);
    }, 500);
    return () => {
      clearInterval(timer);
      if (ours) setInputEnabled(true);
      previous?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open || lesson !== null) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, lesson, onClose]);

  const onKeyDown = (event: ReactKeyboardEvent) => {
    // The game listens on window; only Escape is for it as well.
    if (event.key !== "Escape") event.stopPropagation();
    if (event.key !== "Tab" || lesson !== null) return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), select, [tabindex='0']")];
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (document.activeElement !== edge && !(event.shiftKey && document.activeElement === event.currentTarget)) return;
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
  };

  const goTo = (request: () => void) => {
    useWorldStore.getState().setViewMode("3d");
    useCameraStore.getState().setMode("explore");
    request();
    onClose();
  };
  const travel = (districtId: DistrictId, locationId?: string) => goTo(() => useDistrictStore.getState().requestTravel(districtId, locationId));
  const travelToArea = (id: AreaId, placeId?: string) => goTo(() => useDistrictStore.getState().requestAreaTravel(id, placeId));
  const chosenCar = selected?.kind === "vehicle" ? cars.find((c) => c.id === selected.id) : undefined;
  const openPlace = selected?.kind === "location" ? AREA_LOCATIONS.find((l) => l.id === selected.id) : undefined;

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      inert={!open}
      onKeyDown={onKeyDown}
      className={cn(
        "fixed inset-0 z-40 flex flex-col bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] outline-none transition-[opacity,scale] duration-200 ease-out starting:scale-[1.03] starting:opacity-0",
        open ? "scale-100 opacity-100" : "scale-[1.03] opacity-0",
      )}
    >
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 px-3 py-2 sm:px-5">
        <Link to="/" onClick={onClose} className="rounded-md" aria-label={t("common.nav.home")}>
          <BrandMark className="size-7" />
        </Link>
        <h2 id={titleId} className="sr-only font-display text-xl font-semibold tracking-wide sm:not-sr-only">
          {t("world.map.title")}
        </h2>
        <div className="order-last w-full md:order-none md:w-auto">
          <PageLinks onWorld />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher />
          <AccountArea />
          <Button variant="outline" size="icon" onClick={onClose} aria-label={t("common.close")} title={`${t("common.close")} (Esc)`}>
            <X />
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row [@media(max-height:32rem)]:flex-row">
        <MapCanvas selected={selected} onSelect={setSelected} onLesson={openLesson} player={player} cars={cars.map(({ vehicle, ...at }) => ({ ...at, name: vehicle.model.name }))} onPoint={navigateToPoint} waypoint={waypoint} route={route} passed={passed} />
        <aside
          aria-label={t("world.map.places")}
          className="h-[40dvh] shrink-0 overflow-y-auto overscroll-contain border-t border-white/10 bg-surface-solid/80 lg:h-auto lg:w-80 lg:border-t-0 lg:border-l [@media(max-height:32rem)]:h-auto [@media(max-height:32rem)]:w-72"
        >
          <RoutePanel />
          {selected?.kind === "area" ? <AreaCard id={selected.id} onTravel={travelToArea} /> : openPlace ? <AreaCard id={openPlace.areaId} placeId={openPlace.id} onTravel={travelToArea} /> : selected && selected.kind !== "vehicle" ? <PlaceCard place={selected} onTravel={travel} /> : chosenCar ? <VehicleCard car={chosenCar} /> : <p className="px-4 py-3 text-sm text-muted">{t("world.map.hint")}</p>}
          {selected && <div className="px-4 pb-4"><RouteButton place={selected} /></div>}
          <PlayerProgress />
          <MyVehicles
            cars={cars}
            selected={selected}
            onSelect={setSelected}
            onManage={() => {
              onClose();
              // Once this window has given the player's input back, which the garage then takes itself.
              setTimeout(() => useGarageStore.getState().open({ kind: "garage", vehicleId: null }));
            }}
          />
          <Section title={t("world.map.places")}>
            <PlaceList selected={selected} onSelect={setSelected} />
          </Section>
          {canTour && (
            <Section title={t("common.nav.view")}>
              <LocationNav onGo={onClose} />
              <ViewControls onClose={onClose} />
            </Section>
          )}
        </aside>
      </div>
      {lesson !== null && <LessonDialog lesson={lesson} onClose={closeLesson} />}
    </div>
  );
}

import { ChevronDown, Keyboard, MousePointer2, Navigation, Smartphone } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useIsTouchDevice } from "@/features/character/input/useIsTouchDevice";
import { BUILDINGS } from "@/features/world/config/buildings";
import { DISTRICT_ORDER, DISTRICTS } from "@/features/world/config/districts";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { useWorldStore, type AssetState } from "@/features/world/store/worldStore";
import { cn } from "@/lib/utils";
import { useI18n, useT } from "@/i18n";
import { districtDescription, districtName, districtShort, stopFacts, stopText } from "@/i18n/world";

function AssetBadge({ state }: { state: AssetState | undefined }) {
  const t = useT();
  if (!state || state.status === "loading") return <Badge tone="info">{t("world.asset.loading")}</Badge>;
  if (state.status === "loaded") return <Badge tone="success">{t("world.asset.loaded")}</Badge>;
  return <Badge tone="danger">{t("world.asset.placeholder")}</Badge>;
}

/** One line for every building in the streamed districts. */
function BuildingsBadge({ states }: { states: ReadonlyArray<AssetState | undefined> }) {
  const t = useT();
  const failed = states.filter((s) => s?.status === "error").length;
  if (failed > 0) return <Badge tone="danger">{t("world.buildingsSimple", { count: failed })}</Badge>;
  const loaded = states.filter((s) => s?.status === "loaded").length;
  return <Badge tone={loaded === states.length ? "success" : "info"}>{t("world.buildingsLoaded", { loaded, total: states.length })}</Badge>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

function Hint({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2">
      <span aria-hidden="true" className="mt-0.5 shrink-0 text-accent [&_svg]:size-4">
        {icon}
      </span>
      <span>{children}</span>
    </p>
  );
}

/** Device-appropriate controls help: keyboard instructions never appear on touch devices. */
function ControlsHelp({ exploring, touch }: { exploring: boolean; touch: boolean }) {
  const t = useT();
  if (exploring && touch) {
    return (
      <Hint icon={<Smartphone />}>{t("world.help.touchExplore")}</Hint>
    );
  }
  if (exploring) {
    return (
      <>
        <Hint icon={<Keyboard />}>
          <kbd>W A S D</kbd> {t("world.help.keysWalk")}, <kbd>Shift</kbd> {t("world.help.keysSprint")}, <kbd>Space</kbd> {t("world.help.keysJump")},{" "}
          <kbd>E</kbd> {t("world.help.keysEnter")}, <kbd>Esc</kbd> {t("world.help.keysClose")}.
        </Hint>
        <Hint icon={<MousePointer2 />}>{t("world.help.mouseExplore")}</Hint>
      </>
    );
  }
  return (
    <>
      <Hint icon={<MousePointer2 />}>
        {touch ? t("world.help.touchTour") : t("world.help.mouseTour")}
      </Hint>
      {!touch && <Hint icon={<Keyboard />}>{t("world.help.keyboardTour")}</Hint>}
    </>
  );
}

/**
 * Required by the licences of the bird, of one of the pedestrians (assets-src/third-party/README.md) and of the player
 * character (external-assets.json "3d-person-798ed3").
 */
function ModelCredit({
  text,
  source,
  site = "poly.pizza",
  licence = { name: "CC BY 3.0", url: "https://creativecommons.org/licenses/by/3.0/" },
}: {
  text: string;
  source: string;
  site?: string;
  licence?: { name: string; url: string };
}) {
  const link = "underline underline-offset-2 hover:text-foreground";
  return (
    <p className="mt-4 text-xs leading-relaxed text-muted">
      {text}{" "}
      <a className={link} href={licence.url} target="_blank" rel="noreferrer">
        {licence.name}
      </a>
      {", "}
      <a className={link} href={source} target="_blank" rel="noreferrer">
        {site}
      </a>
    </p>
  );
}

/** CC BY 3.0 models of the seasons (assets-src/third-party/README.md). */
const SEASON_MODELS = [
  { name: "“Christmas Tree” (Vice Cooper)", url: "https://poly.pizza/m/bmiq-VrAaCF" },
  { name: "“Snowman” (Carlos Sanchez Witt)", url: "https://poly.pizza/m/cKYkfU3kdWC" },
  { name: "“Holiday lights” (Poly by Google)", url: "https://poly.pizza/m/2LU0ahKH437" },
  { name: "“Cherry tree” (Poly by Google)", url: "https://poly.pizza/m/1FSDzk-LRdA" },
  { name: "“Beanies” (Poly by Google)", url: "https://poly.pizza/m/81nsVRXaniY" },
] as const;

function SeasonsCredit() {
  const t = useT();
  const link = "underline underline-offset-2 hover:text-foreground";
  return (
    <p className="mt-4 text-xs leading-relaxed text-muted">
      {t("world.seasonsCredit")}{" "}
      <a className={link} href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
        CC BY 3.0
      </a>
      {SEASON_MODELS.map(({ name, url }) => (
        <span key={url}>
          {", "}
          <a className={link} href={url} target="_blank" rel="noreferrer">
            {name}
          </a>
        </span>
      ))}
    </p>
  );
}

/**
 * Context for where the player is. Explore mode: the current district, fast
 * travel and streaming state. Tour mode: the Phase 1 location stop. Both show
 * honest scene status (renderer, quality, draw calls, asset state).
 */
export function WorldInfoPanel() {
  const { t, number } = useI18n();
  const panelId = useId();
  const touch = useIsTouchDevice();
  const exploring = useCameraStore((s) => s.mode === "explore");
  const activeLocation = useWorldStore((s) => s.activeLocation);
  const open = useWorldStore((s) => s.infoPanelOpen);
  const setOpen = useWorldStore((s) => s.setInfoPanelOpen);
  const viewMode = useWorldStore((s) => s.viewMode);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const rendererName = useWorldStore((s) => s.rendererName);
  const tier = useWorldStore((s) => s.resolvedTier);
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const stats = useWorldStore((s) => s.stats);
  const assets = useWorldStore((s) => s.assets);
  const districtId = useDistrictStore((s) => s.currentId);
  const streamed = useDistrictStore((s) => s.loaded);
  const nearbyBuildings = BUILDINGS.filter((b) => streamed.has(b.districtId));
  const requestTravel = useDistrictStore((s) => s.requestTravel);

  const in3D = viewMode === "3d";
  const explore = in3D && exploring;
  const district = districtId ? DISTRICTS[districtId] : null;
  const title = explore ? (district ? districtName(t, district.id) : t("world.cityAvenues")) : stopText(t, activeLocation, "title");
  const description = explore
    ? district
      ? districtDescription(t, district.id)
      : t("world.avenuesDescription")
    : stopText(t, activeLocation, "description");
  const show3DStatus = in3D && rendererStatus === "ready";

  return (
    <aside
      aria-label={t("world.locationDetails")}
      className="pointer-events-auto flex w-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[0_24px_60px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md md:w-80"
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 text-left"
      >
        <span className="font-display text-xl leading-tight font-semibold tracking-wide">{title}</span>
        <ChevronDown aria-hidden="true" className={cn("mt-1 size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>

      <div id={panelId} hidden={!open} className="max-h-[46dvh] overflow-y-auto px-5 pb-5 md:max-h-[calc(100dvh-9rem)]">
        <p className="max-w-[60ch] text-sm leading-relaxed text-foreground/85">{description}</p>

        {explore ? (
          <>
            {district && (
              <dl className="mt-3 divide-y divide-line/70 border-y border-line/70 text-sm">
                <Row label={t("world.status")}>
                  {district.status === "active" ? (
                    <Badge tone="success">{t("world.open")}</Badge>
                  ) : (
                    <Badge tone="warning">{t("world.phase", { phase: district.plannedPhase ?? 0 })}</Badge>
                  )}
                </Row>
                <Row label={t("world.buildingsCount")}>{district.buildingIds.length}</Row>
              </dl>
            )}
            <h2 className="mt-5 mb-2 flex items-center gap-2 text-sm font-semibold">
              <Navigation aria-hidden="true" className="size-4 text-accent" /> {t("world.travel")}
            </h2>
            <ul className="grid grid-cols-2 gap-1.5 text-sm">
              {DISTRICT_ORDER.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => requestTravel(id)}
                    aria-current={id === districtId ? "location" : undefined}
                    className={cn(
                      "w-full rounded-md border px-2.5 py-1.5 text-left",
                      id === districtId ? "border-primary/60 bg-primary/10" : "border-line hover:border-line-strong",
                    )}
                  >
                    {districtShort(t, id)}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          in3D && (
            <dl className="mt-3 divide-y divide-line/70 border-y border-line/70 text-sm">
              {stopFacts(t, activeLocation).map((fact) => (
                <Row key={fact.label} label={fact.label}>
                  {fact.value}
                </Row>
              ))}
            </dl>
          )
        )}

        <h2 className="mt-5 mb-1 text-sm font-semibold">{t("world.scene")}</h2>
        <dl className="divide-y divide-line/70 text-sm">
          {show3DStatus ? (
            <>
              <Row label={t("world.avatar")}>
                <AssetBadge state={assets.developerAvatar} />
              </Row>
              <Row label={t("world.developerTower")}>
                <AssetBadge state={assets.developerTower} />
              </Row>
              <Row label={t("world.buildingsNearby")}>
                <BuildingsBadge states={nearbyBuildings.map((b) => assets[b.assetId])} />
              </Row>
              <Row label={t("world.renderer")}>WebGL 2</Row>
              {rendererName && <Row label={t("world.gpu")}>{rendererName}</Row>}
              <Row label={t("world.graphics")}>
                {t(`world.tier.${tier}`)}
                {qualitySetting === "auto" ? ` ${t("world.auto")}` : ""}
              </Row>
              {stats && (
                <>
                  <Row label={t("world.drawCalls")}>{number(stats.drawCalls)}</Row>
                  <Row label={t("world.triangles")}>{number(stats.triangles)}</Row>
                </>
              )}
            </>
          ) : in3D && (rendererStatus === "checking" || rendererStatus === "context-lost") ? (
            <Row label={t("world.renderer")}>{rendererStatus === "checking" ? t("world.starting") : t("world.reconnecting")}</Row>
          ) : (
            <Row label={t("world.view")}>{t("world.map2d")}</Row>
          )}
        </dl>

        {in3D && (
          <div className="mt-5 grid gap-2 text-sm text-muted [&_kbd]:rounded [&_kbd]:border [&_kbd]:border-line-strong [&_kbd]:px-1 [&_kbd]:font-sans [&_kbd]:text-xs [&_kbd]:text-foreground">
            <ControlsHelp exploring={exploring} touch={touch} />
          </div>
        )}
        {in3D && (
          <>
            <ModelCredit text={t("world.birdsCredit")} source="https://poly.pizza/m/iO3aMS7KK8" />
            <ModelCredit text={t("world.peopleCredit")} source="https://poly.pizza/m/sOUciDsoVV" />
            <ModelCredit
              text={t("world.playerCredit")}
              source="https://sketchfab.com/3d-models/3d-person-798ed33384a640779139afad49e02294"
              site="sketchfab.com"
              licence={{ name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" }}
            />
            <SeasonsCredit />
            {/* CC0 asks for no credit; named anyway, like the other third-party models. */}
            <p className="mt-4 text-xs leading-relaxed text-muted">{t("world.backendCredit")}</p>
            <p className="mt-4 text-xs leading-relaxed text-muted">{t("world.officesCredit")}</p>
          </>
        )}
        <Link to="/credits" className="mt-4 inline-block text-xs text-muted underline-offset-2 hover:text-foreground hover:underline">
          {t("credits.link")}
        </Link>
      </div>
    </aside>
  );
}

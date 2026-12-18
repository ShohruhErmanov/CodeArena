import { ChevronDown, Keyboard, MousePointer2, Navigation, Smartphone } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useIsTouchDevice } from "@/features/character/input/useIsTouchDevice";
import { BUILDINGS } from "@/features/world/config/buildings";
import { DISTRICT_ORDER, DISTRICTS } from "@/features/world/config/districts";
import { WORLD_LOCATIONS } from "@/features/world/config/locations";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { useWorldStore, type AssetState } from "@/features/world/store/worldStore";
import { cn } from "@/lib/utils";

const TIER_LABEL = { low: "Low", medium: "Medium", high: "High" } as const;

function AssetBadge({ state }: { state: AssetState | undefined }) {
  if (!state || state.status === "loading") return <Badge tone="info">Loading</Badge>;
  if (state.status === "loaded") return <Badge tone="success">Loaded</Badge>;
  return <Badge tone="danger">Placeholder shown</Badge>;
}

/** One line for every building in the streamed districts. */
function BuildingsBadge({ states }: { states: ReadonlyArray<AssetState | undefined> }) {
  const failed = states.filter((s) => s?.status === "error").length;
  if (failed > 0) return <Badge tone="danger">{`${failed} shown in simple form`}</Badge>;
  const loaded = states.filter((s) => s?.status === "loaded").length;
  return <Badge tone={loaded === states.length ? "success" : "info"}>{`${loaded} of ${states.length} loaded`}</Badge>;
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
  if (exploring && touch) {
    return (
      <Hint icon={<Smartphone />}>
        Joystick to walk, lightning to sprint, arrow to jump, hand to enter a building. Drag the view to look around, pinch to zoom.
      </Hint>
    );
  }
  if (exploring) {
    return (
      <>
        <Hint icon={<Keyboard />}>
          <kbd>W A S D</kbd> walk, <kbd>Shift</kbd> sprint, <kbd>Space</kbd> jump, <kbd>E</kbd> enter, <kbd>Esc</kbd> close.
        </Hint>
        <Hint icon={<MousePointer2 />}>Drag to look around, scroll to zoom.</Hint>
      </>
    );
  }
  return (
    <>
      <Hint icon={<MousePointer2 />}>
        {touch
          ? "Drag to orbit, pinch to zoom. Tap the tower to fly to it."
          : "Drag to orbit, right-drag to pan, scroll to zoom. Select the tower to fly to it."}
      </Hint>
      {!touch && <Hint icon={<Keyboard />}>Focus the world, then use W A S D or the arrow keys. Q and E rotate.</Hint>}
    </>
  );
}

/**
 * Context for where the player is. Explore mode: the current district, fast
 * travel and streaming state. Tour mode: the Phase 1 location stop. Both show
 * honest scene status (renderer, quality, draw calls, asset state).
 */
export function WorldInfoPanel() {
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
  const location = WORLD_LOCATIONS[activeLocation];
  const title = explore ? (district?.name ?? "City avenues") : location.title;
  const description = explore
    ? (district?.description ?? "The avenues connect the plaza with every district.")
    : location.description;
  const show3DStatus = in3D && rendererStatus === "ready";

  return (
    <aside
      aria-label="Location details"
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
                <Row label="Status">
                  {district.status === "active" ? (
                    <Badge tone="success">Open</Badge>
                  ) : (
                    <Badge tone="warning">Phase {district.plannedPhase}</Badge>
                  )}
                </Row>
                <Row label="Buildings">{district.buildingIds.length}</Row>
              </dl>
            )}
            <h2 className="mt-5 mb-2 flex items-center gap-2 text-sm font-semibold">
              <Navigation aria-hidden="true" className="size-4 text-accent" /> Travel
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
                    {DISTRICTS[id].name.replace(" District", "")}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          in3D && (
            <dl className="mt-3 divide-y divide-line/70 border-y border-line/70 text-sm">
              {location.facts.map((fact) => (
                <Row key={fact.label} label={fact.label}>
                  {fact.value}
                </Row>
              ))}
            </dl>
          )
        )}

        <h2 className="mt-5 mb-1 text-sm font-semibold">Scene</h2>
        <dl className="divide-y divide-line/70 text-sm">
          {show3DStatus ? (
            <>
              <Row label="Avatar">
                <AssetBadge state={assets.developerAvatar} />
              </Row>
              <Row label="Developer Tower">
                <AssetBadge state={assets.developerTower} />
              </Row>
              <Row label="Buildings nearby">
                <BuildingsBadge states={nearbyBuildings.map((b) => assets[b.assetId])} />
              </Row>
              <Row label="Renderer">WebGL 2</Row>
              {rendererName && <Row label="GPU">{rendererName}</Row>}
              <Row label="Graphics">
                {TIER_LABEL[tier]}
                {qualitySetting === "auto" ? " (auto)" : ""}
              </Row>
              {stats && (
                <>
                  <Row label="Draw calls">{stats.drawCalls}</Row>
                  <Row label="Triangles">{stats.triangles.toLocaleString()}</Row>
                </>
              )}
            </>
          ) : in3D && (rendererStatus === "checking" || rendererStatus === "context-lost") ? (
            <Row label="Renderer">{rendererStatus === "checking" ? "Starting" : "Reconnecting"}</Row>
          ) : (
            <Row label="View">2D map</Row>
          )}
        </dl>

        {in3D && (
          <div className="mt-5 grid gap-2 text-sm text-muted [&_kbd]:rounded [&_kbd]:border [&_kbd]:border-line-strong [&_kbd]:px-1 [&_kbd]:font-sans [&_kbd]:text-xs [&_kbd]:text-foreground">
            <ControlsHelp exploring={exploring} touch={touch} />
          </div>
        )}
      </div>
    </aside>
  );
}

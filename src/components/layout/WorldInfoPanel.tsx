import { ChevronDown, Keyboard, MousePointer2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { WORLD_LOCATIONS } from "@/features/world/config/locations";
import { useWorldStore, type AssetState } from "@/features/world/store/worldStore";
import { cn } from "@/lib/utils";

const TIER_LABEL = { low: "Low", medium: "Medium", high: "High" } as const;

function AssetBadge({ state }: { state: AssetState | undefined }) {
  if (!state || state.status === "loading") return <Badge tone="info">Loading</Badge>;
  if (state.status === "loaded") return <Badge tone="success">Loaded</Badge>;
  return <Badge tone="danger">Placeholder shown</Badge>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

/**
 * Context for wherever the camera is: what the place is, plus honest scene
 * status (renderer, quality, draw calls, asset state). Side panel on desktop,
 * collapsible sheet on phones.
 */
export function WorldInfoPanel() {
  const panelId = useId();
  const activeLocation = useWorldStore((s) => s.activeLocation);
  const open = useWorldStore((s) => s.infoPanelOpen);
  const setOpen = useWorldStore((s) => s.setInfoPanelOpen);
  const viewMode = useWorldStore((s) => s.viewMode);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const rendererName = useWorldStore((s) => s.rendererName);
  const tier = useWorldStore((s) => s.resolvedTier);
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const stats = useWorldStore((s) => s.stats);
  const tower = useWorldStore((s) => s.assets.developerTower);

  const location = WORLD_LOCATIONS[activeLocation];
  const show3DStatus = viewMode === "3d" && rendererStatus === "ready";

  return (
    <aside
      aria-label="Location details"
      className={cn(
        "pointer-events-auto flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-[0_24px_60px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md",
        "w-full md:w-80",
      )}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 text-left"
      >
        <span className="font-display text-xl leading-tight font-semibold tracking-wide">{location.title}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("mt-1 size-4 shrink-0 text-muted transition-transform", open ? "rotate-180" : "rotate-0")}
        />
      </button>

      <div id={panelId} hidden={!open} className="max-h-[46dvh] overflow-y-auto px-5 pb-5 md:max-h-[calc(100dvh-9rem)]">
        <p className="max-w-[60ch] text-sm leading-relaxed text-foreground/85">{location.description}</p>

        <dl className="mt-3 divide-y divide-line/70 border-y border-line/70 text-sm">
          {location.facts.map((fact) => (
            <Row key={fact.label} label={fact.label}>
              {fact.value}
            </Row>
          ))}
        </dl>

        <h2 className="mt-5 mb-1 text-sm font-semibold">Scene</h2>
        <dl className="divide-y divide-line/70 text-sm">
          <Row label="Developer Tower">
            <AssetBadge state={tower} />
          </Row>
          {tower?.status === "error" && (
            <p className="py-2 text-xs leading-relaxed text-danger">The model could not load ({tower.message}). A placeholder of the same size is shown.</p>
          )}
          {show3DStatus ? (
            <>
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
          ) : viewMode === "3d" && (rendererStatus === "checking" || rendererStatus === "context-lost") ? (
            <Row label="Renderer">{rendererStatus === "checking" ? "Starting" : "Reconnecting"}</Row>
          ) : (
            <Row label="View">2D map</Row>
          )}
        </dl>

        {viewMode === "3d" && (
          <div className="mt-5 grid gap-2 text-sm text-muted">
            <p className="flex items-start gap-2">
              <MousePointer2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
              Drag to orbit, right-drag to pan, scroll to zoom. Select the tower to fly to it.
            </p>
            <p className="flex items-start gap-2">
              <Keyboard aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
              Focus the world, then use W A S D or the arrow keys. Q and E rotate.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

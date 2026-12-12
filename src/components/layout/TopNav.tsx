import { Box, Footprints, Map as MapIcon, Orbit } from "lucide-react";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { Button } from "@/components/ui/button";
import type { QualitySetting } from "@/features/world/config/quality";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { BrandMark } from "./BrandMark";
import { LocationNav } from "./LocationNav";

const QUALITY_OPTIONS: ReadonlyArray<{ value: QualitySetting; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

export function TopNav() {
  const viewMode = useWorldStore((s) => s.viewMode);
  const setViewMode = useWorldStore((s) => s.setViewMode);
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const setQualitySetting = useWorldStore((s) => s.setQualitySetting);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const can3D = !isRendererUnavailable(rendererStatus);
  const cameraMode = useCameraStore((s) => s.mode);
  const setCameraMode = useCameraStore((s) => s.setMode);

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-4 border-b border-line bg-surface-solid/90 px-4 backdrop-blur-md sm:px-5">
      <a href="/" className="flex items-center gap-2.5 rounded-md" aria-label="CodeArena home">
        <BrandMark className="size-7" />
        <span className="font-display text-lg font-semibold tracking-wide">CodeArena</span>
      </a>

      <LocationNav variant="bar" className="ml-4 hidden lg:block" />

      <div className="ml-auto flex items-center gap-2">
        {viewMode === "3d" && can3D && (
          <label className="hidden items-center gap-2 text-sm text-muted sm:flex">
            Graphics
            <select
              value={qualitySetting}
              onChange={(event) => setQualitySetting(event.target.value as QualitySetting)}
              className="h-8 rounded-md border border-line bg-surface-raised px-2 text-sm text-foreground hover:border-line-strong"
            >
              {QUALITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {viewMode === "3d" && can3D && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCameraMode(cameraMode === "explore" ? "tour" : "explore")}
            aria-label={cameraMode === "explore" ? "Switch to city tour camera" : "Switch to walking"}
          >
            {cameraMode === "explore" ? <Orbit /> : <Footprints />}
            <span className="hidden sm:inline">{cameraMode === "explore" ? "Tour" : "Walk"}</span>
          </Button>
        )}
        {can3D && (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setViewMode(viewMode === "3d" ? "2d" : "3d")}
            aria-pressed={viewMode === "2d"}
          >
            {viewMode === "3d" ? <MapIcon /> : <Box />}
            {viewMode === "3d" ? "2D map" : "3D world"}
          </Button>
        )}
      </div>
    </header>
  );
}

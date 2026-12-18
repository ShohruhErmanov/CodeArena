import { lazy, Suspense, useEffect, useMemo } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { BrandMark } from "@/components/layout/BrandMark";
import { LocationNav } from "@/components/layout/LocationNav";
import { WorldInfoPanel } from "@/components/layout/WorldInfoPanel";
import { readDeviceHints, resolveQualityProfile } from "@/features/world/config/quality";
import { CityMap2D } from "@/features/world/components/CityMap2D";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { cn } from "@/lib/utils";
import { detectWebGL2 } from "@/three/utils/webgl";
import { useT } from "@/i18n";

// three.js, fiber and drei live behind this boundary (≈190 kB gzip): the 2D map never loads them.
const World3D = lazy(() => import("@/features/world/World3D"));

function WorldChunkFallback() {
  const t = useT();
  return (
    <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background">
      <BrandMark className="size-12" />
      <p className="font-display text-lg tracking-wide">{t("world.loadingEngine")}</p>
    </div>
  );
}

/** The 3D Developer City (Phases 1–2): world, 2D map fallback and the location panel. */
export function WorldPage() {
  const t = useT();
  const viewMode = useWorldStore((s) => s.viewMode);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const setRenderer = useWorldStore((s) => s.setRenderer);
  const setResolvedTier = useWorldStore((s) => s.setResolvedTier);

  // Probe once before mounting a Canvas; devices without WebGL 2 go straight to the map.
  useEffect(() => {
    const support = detectWebGL2();
    if (!support.supported) setRenderer("unsupported", { error: support.reason });
  }, [setRenderer]);

  const profile = useMemo(() => resolveQualityProfile(qualitySetting, readDeviceHints()), [qualitySetting]);
  useEffect(() => setResolvedTier(profile.tier), [profile.tier, setResolvedTier]);

  const show3D = viewMode === "3d" && !isRendererUnavailable(rendererStatus);
  // Walking on a phone: info at the top, on-screen controls own the bottom edge.
  const exploring = useCameraStore((s) => s.mode === "explore") && show3D;

  return (
    <>
      <a
        href="#world-info"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface-solid focus:px-3 focus:py-2"
      >
        {t("world.skipToDetails")}
      </a>
      <main className="relative flex-1 overflow-hidden">
        {show3D ? (
          <ErrorBoundary
            fallback={<CityMap2D />}
            onError={(error) => setRenderer("error", { error: `3D module failed to load: ${error.message}` })}
          >
            <Suspense fallback={<WorldChunkFallback />}>
              <World3D profile={profile} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <CityMap2D />
        )}

        <div
          id="world-info"
          className={cn(
            "pointer-events-none absolute inset-x-3 z-20 flex flex-col gap-2 md:inset-x-auto md:top-4 md:right-4 md:bottom-auto",
            exploring ? "top-3" : "bottom-3",
          )}
        >
          <WorldInfoPanel />
          {!exploring && <LocationNav variant="segmented" className="pointer-events-auto lg:hidden" />}
        </div>
      </main>
    </>
  );
}

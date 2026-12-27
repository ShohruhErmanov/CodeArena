import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { BrandMark } from "@/components/layout/BrandMark";
import { WorldInfoPanel } from "@/components/layout/WorldInfoPanel";
import { readDeviceHints, resolveQuality } from "@/features/world/config/quality";
import { AccountButton } from "@/components/layout/AccountButton";
import { MessagesChip } from "@/features/career/components/MessagesChip";
import { useCareerStore } from "@/features/career/store";
import { MoneyChip } from "@/features/economy/components/MoneyChip";
import { useJobsStore } from "@/features/economy/jobs";
import { WeatherBadge } from "@/features/world/climate/WeatherBadge";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { cn } from "@/lib/utils";
import { detectWebGL2 } from "@/three/utils/webgl";
import { useFrontendCatalog } from "@/features/frontend-city/useFrontendCatalog";
import { useT } from "@/i18n";

// three.js, fiber and drei live behind this boundary (≈190 kB gzip): the 2D map never loads them.
const World3D = lazy(() => import("@/features/world/World3D"));
// The map without 3D is for devices without WebGL 2 (or by choice): the others do not wait for its city plan.
const CityMap2D = lazy(() => import("@/features/world/components/CityMap2D").then((m) => ({ default: m.CityMap2D })));

const JobTracker = lazy(() => import("@/features/economy/components/JobTracker"));

const MissionTracker = lazy(() => import("@/features/career/components/MissionTracker"));

/** The mission of the tutorial; its module comes only when there is one. */
function CurrentMission() {
  const playing = useCareerStore((s) => Boolean(s.tutorial?.current));
  return playing && (
    <Suspense fallback={null}>
      <MissionTracker />
    </Suspense>
  );
}

/** The running shift, and its result; its module comes only when there is one. */
function CurrentJob() {
  const shift = useJobsStore((s) => s.shift);
  return shift && (
    <Suspense fallback={null}>
      <JobTracker shift={shift} />
    </Suspense>
  );
}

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
  // Practice progress for the FRONTEND city, in 3D and on the map. Mounting again (back from a challenge) refreshes it.
  useFrontendCatalog();
  const t = useT();
  const viewMode = useWorldStore((s) => s.viewMode);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const setRenderer = useWorldStore((s) => s.setRenderer);
  const setResolvedTier = useWorldStore((s) => s.setResolvedTier);

  // Probe before the first render: devices without WebGL 2 go straight to the map and download no 3D files.
  const [support] = useState(detectWebGL2);
  useEffect(() => {
    if (!support.supported) setRenderer("unsupported", { error: support.reason });
  }, [setRenderer, support]);

  const autoDrop = useWorldStore((s) => s.auto.drop);
  const { profile, resolutionScale } = useMemo(() => resolveQuality(qualitySetting, readDeviceHints(), autoDrop), [qualitySetting, autoDrop]);
  useEffect(() => setResolvedTier(profile.tier), [profile.tier, setResolvedTier]);

  const show3D = viewMode === "3d" && support.supported && !isRendererUnavailable(rendererStatus);
  // Walking on a phone: info at the top, on-screen controls own the bottom edge. Otherwise it sits beside the map button.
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
            fallback={
              <Suspense fallback={null}>
                <CityMap2D />
              </Suspense>
            }
            onError={(error) => setRenderer("error", { error: `3D module failed to load: ${error.message}` })}
          >
            <Suspense fallback={<WorldChunkFallback />}>
              <World3D profile={profile} resolutionScale={resolutionScale} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <Suspense fallback={null}>
            <CityMap2D />
          </Suspense>
        )}

        <div
          id="world-info"
          className={cn(
            "pointer-events-none absolute right-3 z-20 flex flex-col items-start gap-1.5 md:left-auto md:items-end md:top-4 md:right-4 md:bottom-auto",
            exploring ? "top-3 left-3" : "bottom-4 left-[4.75rem]",
          )}
        >
          {/* A phone has it in the corner opposite the panel; held sideways, in the middle, where the directions leave room. */}
          <div className="flex items-center gap-1.5 max-md:fixed max-md:top-3 max-md:right-3 max-md:[@media(max-height:32rem)]:right-1/2 max-md:[@media(max-height:32rem)]:translate-x-1/2">
            {/* On a phone the bell hangs under the account: beside it there is no room for a long place name. */}
            <MessagesChip className="max-md:[@media(min-height:32rem)]:absolute max-md:[@media(min-height:32rem)]:top-full max-md:[@media(min-height:32rem)]:right-0 max-md:[@media(min-height:32rem)]:mt-1.5" />
            <MoneyChip />
            <AccountButton />
          </div>
          <WorldInfoPanel />
          <WeatherBadge />
          <CurrentJob />
          {exploring && <CurrentMission />}
        </div>
      </main>
    </>
  );
}

import { useCallback, useRef } from "react";
import type { RootState } from "@react-three/fiber";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ThreeDCanvas } from "@/three/components/ThreeDCanvas";
import { formatRendererName } from "@/three/utils/webgl";
import { WORLD_LOCATIONS } from "../config/locations";
import type { QualityProfile } from "../config/quality";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useWorldStore } from "../store/worldStore";
import { DeveloperCityScene } from "../scenes/DeveloperCityScene";

interface WorldExperienceProps {
  profile: QualityProfile;
  resolutionScale: number;
}

/**
 * The 3D view: a focusable wrapper (keyboard navigation scope) around the Canvas,
 * with an error boundary that hands control to the 2D experience if WebGL fails.
 */
export function WorldExperience({ profile, resolutionScale }: WorldExperienceProps) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const setRenderer = useWorldStore((s) => s.setRenderer);

  const handleCreated = useCallback(
    (state: RootState) => {
      const gl = state.gl.getContext();
      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      const name = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : null;
      setRenderer("ready", { name: formatRendererName(name) });
    },
    [setRenderer],
  );
  const handleContextLost = useCallback(() => setRenderer("context-lost"), [setRenderer]);
  const handleContextRestored = useCallback(() => setRenderer("ready"), [setRenderer]);
  const handleError = useCallback(
    (error: Error) => setRenderer("error", { error: error.message }),
    [setRenderer],
  );

  const initial = WORLD_LOCATIONS.overview.camera.position;

  return (
    <div
      ref={scopeRef}
      tabIndex={0}
      aria-label="3D Developer City. Use W A S D or arrow keys to move, Q and E to rotate, plus and minus to zoom."
      className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/70"
    >
      <ErrorBoundary fallback={null} onError={handleError}>
        <ThreeDCanvas
          // Shadow-map support is fixed when materials compile, so toggling shadows remounts the canvas.
          key={profile.shadows ? "shadows" : "no-shadows"}
          maxDpr={profile.maxDpr}
          resolutionScale={resolutionScale}
          shadows={profile.shadows}
          cameraPosition={initial}
          label="CodeArena Developer City: a city at dusk with the Developer Tower at its centre."
          onCreated={handleCreated}
          onContextLost={handleContextLost}
          onContextRestored={handleContextRestored}
        >
          <DeveloperCityScene profile={profile} reducedMotion={reducedMotion} keyboardScopeRef={scopeRef} />
        </ThreeDCanvas>
      </ErrorBoundary>
    </div>
  );
}

import { LoadingOverlay } from "@/components/layout/LoadingOverlay";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import type { QualityProfile } from "./config/quality";
import { WorldExperience } from "./components/WorldExperience";
import { useWorldStore } from "./store/worldStore";

// This module is loaded lazily, only on devices with WebGL 2. Start the tower
// download as soon as it arrives, in parallel with the Canvas start-up.
useManagedGLTF.preload(assetUrl(MODEL_ASSETS.developerTower));

/**
 * Everything that needs three.js: the Canvas, its loading overlay and the
 * context-loss notice. Kept behind React.lazy so the 2D experience and the app
 * shell never download the 3D runtime.
 */
export default function World3D({ profile }: { profile: QualityProfile }) {
  const contextLost = useWorldStore((s) => s.rendererStatus === "context-lost");
  return (
    <>
      <WorldExperience profile={profile} />
      <LoadingOverlay />
      {contextLost && (
        <p
          role="alert"
          className="absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-danger/40 bg-surface-solid px-4 py-2 text-sm"
        >
          The graphics context was lost. Waiting for the browser to restore it.
        </p>
      )}
    </>
  );
}

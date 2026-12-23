import { LoadingOverlay } from "@/components/layout/LoadingOverlay";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { readDeviceHints, resolveQuality, type QualityProfile } from "./config/quality";
import { WorldExperience } from "./components/WorldExperience";
import { useTashkentLight } from "./hooks/useTashkentLight";
import { useWorldStore } from "./store/worldStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { ExploreOverlay } from "@/features/character/components/ExploreOverlay";
import { AVATAR_URLS } from "@/features/avatar/assets";
import { useT } from "@/i18n";

// This module is loaded lazily, only on devices with WebGL 2. Start the tower
// download as soon as it arrives, in parallel with the Canvas start-up.
useManagedGLTF.preload(assetUrl(MODEL_ASSETS.developerTower));
useManagedGLTF.preload(assetUrl(MODEL_ASSETS.landmarksFar));
const { qualitySetting, auto } = useWorldStore.getState();
useManagedGLTF.preload(AVATAR_URLS[resolveQuality(qualitySetting, readDeviceHints(), auto.drop).profile.avatarDetail].avatar);
useManagedGLTF.preload(assetUrl(MODEL_ASSETS.cityStreets));
useManagedGLTF.preload(assetUrl(MODEL_ASSETS.buildingKit));
useManagedGLTF.preload(assetUrl(MODEL_ASSETS.streetProps));

/**
 * Everything that needs three.js: the Canvas, its loading overlay and the
 * context-loss notice. Kept behind React.lazy so the 2D experience and the app
 * shell never download the 3D runtime.
 */
export default function World3D({ profile, resolutionScale }: { profile: QualityProfile; resolutionScale: number }) {
  const t = useT();
  useTashkentLight();
  const contextLost = useWorldStore((s) => s.rendererStatus === "context-lost");
  const exploring = useCameraStore((s) => s.mode === "explore");
  const ready = useWorldStore((s) => s.sceneReady);
  return (
    <>
      <WorldExperience profile={profile} resolutionScale={resolutionScale} />
      <LoadingOverlay />
      {exploring && ready && <ExploreOverlay />}
      {contextLost && (
        <p
          role="alert"
          className="absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-danger/40 bg-surface-solid px-4 py-2 text-sm"
        >
          {t("world.contextLost")}
        </p>
      )}
    </>
  );
}

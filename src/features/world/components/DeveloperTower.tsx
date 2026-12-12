import { Suspense, useCallback, useEffect, useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { GLBModel } from "@/three/loaders/GLBModel";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { palette } from "@/three/materials/palette";
import { useWorldStore } from "../store/worldStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { PlaceholderTower } from "./PlaceholderTower";

const ASSET = MODEL_ASSETS.developerTower;

/**
 * The Developer Tower: loads the Blender-made GLB, shows a wireframe silhouette
 * while it streams and a solid stand-in if it fails (the failure is reported to
 * the info panel, never hidden). Clicking the tower flies the camera to it.
 */
export function DeveloperTower() {
  const url = assetUrl(ASSET);
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const goTo = useWorldStore((s) => s.goTo);
  const isActive = useWorldStore((s) => s.activeLocation === "tower");
  const [hovered, setHovered] = useState(false);

  // No "loading" write on mount: a missing state already means loading, and child
  // effects (GLBModel's onLoaded) run before this component's effects would.

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  const handleLoaded = useCallback(() => setAssetState(ASSET.id, { status: "loaded" }), [setAssetState]);
  const handleError = useCallback(
    (error: Error) => setAssetState(ASSET.id, { status: "error", message: error.message }),
    [setAssetState],
  );

  // Tour mode: click flies the camera to the tower. Explore mode: the tower is entered with E at its door,
  // and drags that end over it are camera orbits, not clicks.
  const exploring = useCameraStore((s) => s.mode === "explore");
  const onClick = (event: ThreeEvent<MouseEvent>) => {
    if (exploring) return;
    event.stopPropagation();
    goTo("tower");
  };

  return (
    <group
      name="developer-tower"
      onClick={onClick}
      onPointerOver={(event) => {
        if (exploring) return;
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <ErrorBoundary fallback={<PlaceholderTower variant="fallback" />} onError={handleError} resetKeys={[url]}>
        <Suspense fallback={<PlaceholderTower variant="loading" />}>
          <GLBModel url={url} onLoaded={handleLoaded} />
        </Suspense>
      </ErrorBoundary>

      {/* Selection ring: shows hover/focus without touching the asset's materials. */}
      <mesh position={[0, 0.34, 0]} rotation-x={-Math.PI / 2} visible={!exploring && (hovered || isActive)}>
        <ringGeometry args={[13.2, 13.8, 96]} />
        <meshBasicMaterial color={hovered ? palette.violet : palette.electricBlue} toneMapped={false} />
      </mesh>
    </group>
  );
}

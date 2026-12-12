import { CameraControls, type CameraControlsImpl } from "@react-three/drei";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Box3, Vector3 } from "three";
import { CAMERA_LIMITS, WORLD_LOCATIONS } from "../config/locations";
import { useWorldStore } from "../store/worldStore";
import { useKeyboardCamera } from "@/three/cameras/useKeyboardCamera";

type Controls = CameraControlsImpl;

interface CameraRigProps {
  reducedMotion: boolean;
  /** Element whose focus enables keyboard navigation (the canvas wrapper). */
  keyboardScopeRef: RefObject<HTMLElement | null>;
}

/**
 * Smooth orbit/dolly/truck camera (camera-controls), driven by the world store:
 * selecting a location tweens the camera to its framing, or cuts to it when the
 * user prefers reduced motion. Limits keep the camera above ground and inside
 * the district.
 */
export function CameraRig({ reducedMotion, keyboardScopeRef }: CameraRigProps) {
  const controlsRef = useRef<Controls | null>(null);
  const placedRef = useRef(false);
  const activeLocation = useWorldStore((s) => s.activeLocation);
  const navigationNonce = useWorldStore((s) => s.navigationNonce);

  const boundary = useMemo(() => {
    const { halfExtent, minY, maxY } = CAMERA_LIMITS.targetBounds;
    return new Box3(new Vector3(-halfExtent, minY, -halfExtent), new Vector3(halfExtent, maxY, halfExtent));
  }, []);

  useEffect(() => {
    controlsRef.current?.setBoundary(boundary);
  }, [boundary]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const { position, target } = WORLD_LOCATIONS[activeLocation].camera;
    // The first placement is a cut: there is no meaningful "previous" view to fly from.
    const smooth = placedRef.current && !reducedMotion;
    placedRef.current = true;
    void controls.setLookAt(...position, ...target, smooth);
  }, [activeLocation, navigationNonce, reducedMotion]);

  useKeyboardCamera(controlsRef, { smooth: !reducedMotion, scopeRef: keyboardScopeRef });

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      minDistance={CAMERA_LIMITS.minDistance}
      maxDistance={CAMERA_LIMITS.maxDistance}
      minPolarAngle={CAMERA_LIMITS.minPolarAngle}
      maxPolarAngle={CAMERA_LIMITS.maxPolarAngle}
      smoothTime={reducedMotion ? 0 : 0.35}
      draggingSmoothTime={reducedMotion ? 0 : 0.12}
      dollySpeed={0.6}
      truckSpeed={1.2}
    />
  );
}

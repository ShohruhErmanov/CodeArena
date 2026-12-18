import { useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useMemo, useRef, useState, type RefObject } from "react";
import { Vector3, type Object3D } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { KitInstances } from "@/three/kit/KitInstances";
import type { KitDrawOptions } from "@/three/kit/kitBatches";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import type { QualityProfile } from "@/features/world/config/quality";
import { useWorldStore } from "@/features/world/store/worldStore";
import { shouldStream } from "@/features/world/systems/streaming";
import { FRONTEND_STREAMING } from "../config/layout";
import { frontendKitPlacements } from "../config/kitPlacements";
import { ChallengeBeacons } from "./ChallengeBeacons";
import { FrontendProxy } from "./FrontendProxy";
import { LessonSigns } from "./LessonSigns";

const CHECK_INTERVAL = 0.25;
const URL = assetUrl(MODEL_ASSETS.frontendCity);

interface FrontendCityProps {
  profile: QualityProfile;
  /** The avatar in explore mode; null in tour mode, where the orbit target is used. */
  focusRef: RefObject<Object3D | null>;
  /** Upper limit for the streaming radius, as for the districts. */
  reach: number;
  exploring: boolean;
  reducedMotion: boolean;
}

/**
 * The FRONTEND learning city. Its detailed kit (one file, a few draw calls) streams in only
 * near the area; until then, and if the file is missing, plain blocks stand in. Lesson content
 * and challenge states come from the Practice catalogue (useFrontendCatalog on the world page).
 */
export function FrontendCity({ profile, focusRef, reach, exploring, reducedMotion }: FrontendCityProps) {
  const [near, setNear] = useState(false);
  const [kitReady, setKitReady] = useState(false);
  const nearRef = useRef(false);
  const timer = useRef(CHECK_INTERVAL);
  const target = useRef(new Vector3());
  const setAssetState = useWorldStore((s) => s.setAssetState);

  useFrame((state, delta) => {
    timer.current += delta;
    if (timer.current < CHECK_INTERVAL) return;
    timer.current = 0;
    const controls = state.controls as { getTarget?: (out: Vector3) => Vector3 } | null;
    const focus = focusRef.current?.position ?? controls?.getTarget?.(target.current) ?? state.camera.position;
    const [cx, cz] = FRONTEND_STREAMING.center;
    const next = shouldStream(Math.hypot(focus.x - cx, focus.z - cz), Math.min(FRONTEND_STREAMING.radius, reach), nearRef.current);
    if (next === nearRef.current) return;
    nearRef.current = next;
    setNear(next);
    if (!next) setKitReady(false);
  });

  const placements = useMemo(() => frontendKitPlacements(profile.tier), [profile.tier]);
  const draw = useMemo<KitDrawOptions>(
    () => ({ castShadow: profile.shadows, shadowless: ["plain", "paving", "asphalt"], plainFoliage: true }),
    [profile.shadows],
  );
  const onLoaded = useCallback(() => {
    setKitReady(true);
    setAssetState("frontendCity", { status: "loaded" });
  }, [setAssetState]);
  const onError = useCallback(
    (error: Error) => {
      setKitReady(false);
      setAssetState("frontendCity", { status: "error", message: describeAssetError(error) });
    },
    [setAssetState],
  );

  return (
    <group name="frontend-city">
      {!kitReady && <FrontendProxy />}
      {near && (
        <ErrorBoundary fallback={null} onError={onError}>
          <Suspense fallback={null}>
            <KitInstances name="frontend-kit" url={URL} placements={placements} draw={draw} detail={profile.surfaceDetail} onLoaded={onLoaded} />
            <ChallengeBeacons animate={exploring && !reducedMotion} interactive={exploring} />
            <LessonSigns limit={profile.tier === "low" ? 4 : 8} />
          </Suspense>
        </ErrorBoundary>
      )}
    </group>
  );
}

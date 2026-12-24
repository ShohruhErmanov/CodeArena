import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useRef } from "react";
import type { Group } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { DISTRICT_ORDER, DISTRICTS } from "../../config/districts";
import type { QualityProfile } from "../../config/quality";
import { CITY_PROPS, cityBlocksFor, SEASONAL } from "../../config/worldLayout";
import { openLayout, openStrings } from "../../openworld/layout";
import { useWorldStore } from "../../store/worldStore";
import { useCalendar } from "../calendarStore";
import { climate } from "../climateState";
import { festiveFlakes, festiveStrings } from "./festiveLights";
import type { SeasonalLayout, SeasonPiece, Spot } from "./layout";
import { SeasonBatch, type SeasonItem } from "./seasonBatch";
import { bushPiece, flowerPiece, snowmanPiece, treePiece } from "./seasonLook";

const PIECES: readonly SeasonPiece[] = [
  "birch", "birch-gold", "birch-amber", "birch-bare", "birch-snow", "cherry", "bush-snow", "flower-red", "flower-yellow", "flower-violet",
  "christmas-tree", "holiday-lights", "present", "snowman", "snowflake",
];

const ARRIVALS = DISTRICT_ORDER.map((id) => DISTRICTS[id].navigation.entryPoint);

/** How far the pieces are drawn, metres: big things, lights, small things. */
const REACH: Record<QualityProfile["tier"], { tree: number; light: number; small: number }> = {
  low: { tree: 60, light: 34, small: 22 },
  medium: { tree: 110, light: 60, small: 38 },
  high: { tree: 170, light: 80, small: 50 },
};

/** The old city's seasonal spots and those of the open world around it. */
function allSpots(): SeasonalLayout {
  const { seasonal } = openLayout();
  const both = (key: keyof SeasonalLayout) => [...SEASONAL[key], ...seasonal[key]];
  return { trees: both("trees"), flowers: both("flowers"), bushes: both("bushes"), snowmen: both("snowmen"), festiveTrees: both("festiveTrees"), presents: both("presents") };
}

function itemsFor(profile: QualityProfile): SeasonItem[] {
  const reach = REACH[profile.tier];
  const calendar = useCalendar.getState;
  const at = ({ x, y, z, yaw, scale }: Spot, far: number, piece: SeasonItem["piece"]): SeasonItem => ({ x, y, z, yaw, scale: [scale, scale, scale], reach: far, piece });
  const festive = (piece: SeasonPiece) => () => (calendar().newYear ? piece : null);
  const light = profile.tier === "low";
  const spots = allSpots();
  return [
    ...spots.trees.map((s) => at(s, reach.tree, () => treePiece(calendar(), s))),
    // Low draws every other flower.
    ...spots.flowers.filter((_, i) => !light || i % 2 === 0).map((s) => at(s, reach.small, () => flowerPiece(calendar(), s))),
    ...spots.bushes.map((s) => at(s, reach.small, () => bushPiece())),
    ...spots.snowmen.map((s) => at(s, reach.small * 1.6, () => snowmanPiece(calendar()))),
    ...spots.festiveTrees.map((s) => at(s, reach.tree, festive("christmas-tree"))),
    ...spots.presents.map((s) => at(s, reach.small, festive("present"))),
    ...[...festiveStrings(CITY_PROPS, cityBlocksFor(profile.cityBlockCount), ARRIVALS), ...openStrings()].map((s) => ({ ...at(s, reach.light, festive("holiday-lights")), scale: [s.length, s.scale, s.scale] as const })),
    ...festiveFlakes([...CITY_PROPS, ...openLayout().props]).map((s) => at(s, reach.light, festive("snowflake"))),
  ];
}

/** Snow gathers slowly; the snowy varieties are looked at again whenever it has changed this much. */
const SNOW_STEP = 0.05;

function Planting({ profile }: { profile: QualityProfile }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.seasons));
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  const batchRef = useRef<SeasonBatch>(null);
  const snowAt = useRef(0);

  useLayoutEffect(() => {
    const batch = new SeasonBatch(scene, PIECES, itemsFor(profile), profile.shadows);
    batch.refresh(true);
    batchRef.current = batch;
    snowAt.current = climate.snowCover;
    groupRef.current?.add(batch.mesh, batch.halos);
    setAssetState("seasons", { status: "loaded" });
    invalidate();
    const unsubscribe = useCalendar.subscribe(() => {
      batch.refresh();
      invalidate();
    });
    return () => {
      unsubscribe();
      batchRef.current = null;
      batch.dispose();
    };
  }, [scene, profile, invalidate, setAssetState]);

  useFrame(({ camera, size, viewport }, delta) => {
    const batch = batchRef.current;
    if (!batch) return;
    if (Math.abs(climate.snowCover - snowAt.current) > SNOW_STEP) {
      snowAt.current = climate.snowCover;
      batch.refresh();
    }
    batch.setViewHeight(size.height * viewport.dpr);
    if (batch.update(camera.position, Math.min(delta, 0.1))) invalidate();
  });

  return <group ref={groupRef} name="seasonal-city" />;
}

/** Birches, blossom, flower beds, snowmen and the New Year. Without their file the city simply keeps its own trees. */
export function SeasonalCity({ profile }: { profile: QualityProfile }) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onError = useCallback((error: Error) => setAssetState("seasons", { status: "error", message: describeAssetError(error) }), [setAssetState]);
  return (
    <ErrorBoundary fallback={null} onError={onError}>
      <Suspense fallback={null}>
        <Planting profile={profile} />
      </Suspense>
    </ErrorBoundary>
  );
}

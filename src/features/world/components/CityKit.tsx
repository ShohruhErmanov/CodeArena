import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Group, Object3D } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { KitInstances } from "@/three/kit/KitInstances";
import type { KitDrawOptions, KitPlacement } from "@/three/kit/kitBatches";
import { assetUrl, describeAssetError, MODEL_ASSETS, type AssetId } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { mergeModel } from "@/three/materials/mergedSurface";
import { SeeThrough } from "@/three/materials/seeThrough";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import { stackBuilding } from "../config/buildingStack";
import type { QualityProfile } from "../config/quality";
import type { PropPiece } from "../config/streetProps";
import { CITY_PROPS, cityBlocksFor } from "../config/worldLayout";
import { useWorldStore } from "../store/worldStore";
import { CentralPlaza } from "./CentralPlaza";
import { CityBlocks } from "./CityBlocks";

interface CityPartProps {
  profile: QualityProfile;
}

interface CityAssetProps {
  id: AssetId;
  fallback: ReactNode;
  children: (onLoaded: () => void) => ReactNode;
}

/** Reports the asset state and keeps the world usable when a file is missing. */
function CityAsset({ id, fallback, children }: CityAssetProps) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onLoaded = useCallback(() => setAssetState(id, { status: "loaded" }), [id, setAssetState]);
  const onError = useCallback(
    (error: Error) => setAssetState(id, { status: "error", message: describeAssetError(error) }),
    [id, setAssetState],
  );
  return (
    <ErrorBoundary fallback={fallback} onError={onError}>
      <Suspense fallback={null}>{children(onLoaded)}</Suspense>
    </ErrorBoundary>
  );
}

/** Low starts hiding small parts closer to the camera. */
const reachScale = (profile: QualityProfile) => (profile.tier === "low" ? 0.49 : 1);

/** Beyond these distances the camera sees the simple versions: flat walls with windows, trees without loose leaves. */
const FAR = {
  low: { building: 24, tree: 11 },
  medium: { building: 44, tree: 28 },
  high: { building: 62, tree: 39 },
} as const satisfies Record<QualityProfile["tier"], { building: number; tree: number }>;

function buildingDraw(profile: QualityProfile): KitDrawOptions {
  return {
    castShadow: profile.shadows,
    // Frames, glass and lights sit on walls that already cast.
    shadowless: ["plain"],
    plainFoliage: true,
  };
}

/** Metres at which each small piece stops being drawn. Low also bounds the distant street trees. */
const FURNITURE_REACH: Partial<Record<PropPiece, number>> = {
  Grass: 45,
  Bush: 78,
  Bench: 80,
  Bin: 60,
  Bollard: 60,
  Planter: 82,
  Plaza_Lamp: 110,
  Street_Light: 130,
};

function furnitureDraw(profile: QualityProfile, seeThrough: SeeThrough): KitDrawOptions {
  return {
    castShadow: profile.shadows,
    prepareMaterial: (group, material) => {
      if (group === "foliage") seeThrough.apply(material);
    },
    reach: (piece) => {
      if (profile.tier === "low" && piece === "Tree_Lite") return 62;
      return (FURNITURE_REACH[piece as PropPiece] ?? Infinity) * reachScale(profile);
    },
  };
}

/** The city blocks as varied buildings from building-kit.glb. Footprints and heights are the blocks' own. */
export function CityBuildings({ profile }: CityPartProps) {
  const placements = useMemo<KitPlacement[]>(() => {
    const beyond = FAR[profile.tier].building;
    return cityBlocksFor(profile.cityBlockCount)
      .flatMap((block, index) => stackBuilding(block, index))
      .map((p) => (p.piece === "Pad" ? p : { ...p, far: { piece: `Far_${p.piece.replace("Storey2", "Storey")}`, beyond } }));
  }, [profile.cityBlockCount, profile.tier]);
  const draw = useMemo(() => buildingDraw(profile), [profile]);
  return (
    <CityAsset id="buildingKit" fallback={<CityBlocks count={profile.cityBlockCount} castShadow={profile.shadows} />}>
      {(onLoaded) => (
        <KitInstances
          name="city-buildings"
          url={assetUrl(MODEL_ASSETS.buildingKit)}
          placements={placements}
          draw={draw}
          detail={profile.surfaceDetail}
          onLoaded={onLoaded}
        />
      )}
    </CityAsset>
  );
}

/** Low keeps every solid piece, so colliders always match what is drawn, but uses lighter trees and no loose plants. */
function furnitureFor(tier: QualityProfile["tier"]): readonly KitPlacement[] {
  const beyond = FAR[tier].tree;
  // The traffic draws its own lights at these places (src/features/traffic/signals/placement.ts); their solids stay here.
  const standing = CITY_PROPS.filter((p) => p.piece !== "Traffic_Light");
  const drawn: readonly KitPlacement[] = tier === "low" ? standing.filter((p) => p.piece !== "Grass" && p.piece !== "Bush") : standing;
  return drawn.map((p) => {
    if (p.piece === "Plaza_Tree") return { ...p, far: { piece: "Plaza_Tree_Lite", beyond } };
    if (p.piece !== "Street_Tree") return p;
    return tier === "low" ? { ...p, piece: "Tree_Lite" } : { ...p, far: { piece: "Tree_Lite", beyond } };
  });
}

interface StreetFurnitureProps extends CityPartProps {
  /** Player to keep in view through the trees; null in tour mode. */
  followRef: RefObject<Object3D | null> | null;
}

/** Trees, lights, benches and planting from street-props.glb. */
export function StreetFurniture({ profile, followRef }: StreetFurnitureProps) {
  const [seeThrough] = useState(() => new SeeThrough());
  const placements = useMemo(() => furnitureFor(profile.tier), [profile.tier]);
  const draw = useMemo(() => furnitureDraw(profile, seeThrough), [profile, seeThrough]);
  useFrame(({ camera }) => seeThrough.update(camera, followRef?.current?.position ?? null));
  return (
    <CityAsset id="streetProps" fallback={null}>
      {(onLoaded) => (
        <KitInstances
          name="street-furniture"
          url={assetUrl(MODEL_ASSETS.streetProps)}
          placements={placements}
          draw={draw}
          detail={profile.surfaceDetail}
          onLoaded={onLoaded}
        />
      )}
    </CityAsset>
  );
}

/** Flat paving does not cast; of what stands on it, only the opaque structure does. */
/** House fronts painted around the old edge of the world. The open world is there now, and roads lead through them. */
const OLD_BACKDROP = "Waterfront";
const CASTING_NODE = "City_Details";
const CASTING_MATERIALS = new Set(["CA_Stone", "CA_Facade", "CA_Paint", "CA_Metal"]);

function StreetModel({ profile, onLoaded }: CityPartProps & { onLoaded: () => void }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityStreets));
  const library = useMaterialLibrary(profile.surfaceDetail);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  useLayoutEffect(() => {
    const model = mergeModel(scene, library, {
      castShadow: profile.shadows,
      without: OLD_BACKDROP,
      casts: (material, mesh) =>
        (mesh.name === CASTING_NODE || mesh.parent?.name === CASTING_NODE) && CASTING_MATERIALS.has(material),
    });
    groupRef.current?.add(...model.meshes);
    invalidate();
    onLoaded();
    return model.dispose;
  }, [scene, library, profile.shadows, invalidate, onLoaded]);
  return <group ref={groupRef} name="city-streets" />;
}

/** Roads, pavements, the plaza, the tower entrance and district signs: one static model. */
export function CityStreets({ profile }: CityPartProps) {
  return (
    <CityAsset id="cityStreets" fallback={<CentralPlaza />}>
      {(onLoaded) => <StreetModel profile={profile} onLoaded={onLoaded} />}
    </CityAsset>
  );
}

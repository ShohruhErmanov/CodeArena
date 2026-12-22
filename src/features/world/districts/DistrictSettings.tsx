import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { BoxGeometry, type Group, type Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, describeAssetError, MODEL_ASSETS, type AssetId } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { mergeModel } from "@/three/materials/mergedSurface";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import { useDisposables } from "@/three/utils/useDisposables";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { footprintsOf, hasSetting, settingItems, type SettingDistrictId } from "../config/districtSettings";
import type { QualityProfile } from "../config/quality";
import { useDistrictStore } from "../store/districtStore";
import { useWorldStore } from "../store/worldStore";

const ASSETS: Record<SettingDistrictId, AssetId> = {
  "central-plaza": "settingPlaza",
  tech: "settingTech",
  learning: "settingLearning",
  competition: "settingCompetition",
  company: "settingCompany",
  marketplace: "settingMarketplace",
};

/** Keep the paving visible, drop distant street detail before the district leaves the stream. */
const DETAIL_REACH = { low: 62, medium: 100, high: 149 };
/** Beyond this the shadows of benches and signs are a few pixels wide: leave them out of the shadow pass. */
const SHADOW_REACH = 63;
const PAVING = new Set(["CA_Paving", "CA_Grass"]);

function limit(meshes: readonly Mesh[], visible: boolean, castShadow: boolean): void {
  for (const mesh of meshes) {
    mesh.visible = visible;
    mesh.castShadow = castShadow;
  }
}

const atlasPosts = settingItems("central-plaza").filter((item) => item.type === "wayfinder");

// Pick the actual screen in the merged model. Ignore orbit drags and distant clicks.
function openAtlas(event: ThreeEvent<MouseEvent>) {
  if (event.delta > 4 || event.distance > 14 || !event.object.visible) return;
  const { x, y, z } = event.point;
  if (y < 1.13 || y > 2.07) return;
  if (atlasPosts.some((post) => Math.abs(post.x - x) <= 0.29 && z > post.z + 0.12 && z < post.z + 0.25)) {
    event.stopPropagation();
    useWorldStore.getState().setViewMode("2d");
  }
}

interface SettingProps {
  id: SettingDistrictId;
  profile: QualityProfile;
}

function SettingModel({ id, profile, onLoaded }: SettingProps & { onLoaded: () => void }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS[ASSETS[id]]));
  const library = useMaterialLibrary(profile.surfaceDetail);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  const standing = useRef<Mesh[]>([]);

  useLayoutEffect(() => {
    const model = mergeModel(scene, library, { castShadow: profile.shadows, casts: (material) => !PAVING.has(material), plainFoliage: true });
    // Paving stays visible from afar; everything that stands on it is limited by distance.
    standing.current = model.meshes.filter((m) => !/paving|grass/.test(m.name));
    groupRef.current?.add(...model.meshes);
    invalidate();
    onLoaded();
    return () => {
      standing.current = [];
      model.dispose();
    };
  }, [scene, library, profile.shadows, invalidate, onLoaded]);

  const [x, z] = DISTRICTS[id].position;
  const { shadows } = profile;
  const reach = id === "central-plaza" && profile.tier !== "low" ? Infinity : DETAIL_REACH[profile.tier];
  useFrame(({ camera }) => {
    const distance = Math.hypot(camera.position.x - x, camera.position.z - z);
    limit(standing.current, distance < reach, shadows && distance < SHADOW_REACH);
  });

  return <group ref={groupRef} name={`setting-${id}`} onClick={id === "central-plaza" ? openAtlas : undefined} />;
}

/** Plain blocks where the solid items are, so the player never bumps into something invisible. */
function SettingFallback({ id, profile }: SettingProps) {
  const { geometry } = useDisposables(() => ({
    geometry: mergeGeometries(
      settingItems(id).flatMap(footprintsOf).map((f) => {
        const [w, d] = f.kind === "box" ? [f.halfWidth * 2, f.halfDepth * 2] : [f.radius * 1.6, f.radius * 1.6];
        return new BoxGeometry(w, f.height, d).rotateY(f.kind === "box" ? f.yaw : 0).translate(f.x, f.height / 2, f.z);
      }),
    ),
  }));
  const material = useMaterialLibrary(profile.surfaceDetail).get("CA_Paint");
  return <mesh name={`setting-${id}-fallback`} geometry={geometry} material={material} castShadow={profile.shadows} receiveShadow />;
}

function DistrictSetting({ id, profile }: SettingProps) {
  const loaded = useDistrictStore((s) => s.loaded.has(id));
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const asset = ASSETS[id];
  const onLoaded = useCallback(() => setAssetState(asset, { status: "loaded" }), [asset, setAssetState]);
  const onError = useCallback(
    (error: Error) => setAssetState(asset, { status: "error", message: describeAssetError(error) }),
    [asset, setAssetState],
  );
  const fallback = useMemo(() => <SettingFallback id={id} profile={profile} />, [id, profile]);
  if (!loaded) return null;
  return (
    <ErrorBoundary fallback={<Suspense fallback={null}>{fallback}</Suspense>} onError={onError}>
      <Suspense fallback={null}>
        <SettingModel id={id} profile={profile} onLoaded={onLoaded} />
      </Suspense>
    </ErrorBoundary>
  );
}

/** Ground, signs and furniture of each district: one GLB per district, streamed with it and released again. */
export function DistrictSettings({ profile }: { profile: QualityProfile }) {
  return DISTRICT_ORDER.filter(hasSetting).map((id) => <DistrictSetting key={id} id={id} profile={profile} />);
}

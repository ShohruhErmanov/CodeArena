import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Box3, Frustum, Matrix4, MeshStandardMaterial, Vector3, type Camera, type Group, type Mesh } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { mergeModel, type MergeOptions } from "@/three/materials/mergedSurface";
import { palette } from "@/three/materials/palette";
import { Skyline } from "@/three/materials/skyline";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import { useDisposables } from "@/three/utils/useDisposables";
import { PlaceholderTower } from "../components/PlaceholderTower";
import { LANDMARK_BUILDINGS, type LandmarkBuilding } from "../config/buildings";
import { showsDetail, skylineNode } from "../config/landmarks";
import type { QualityProfile } from "../config/quality";
import { isFurnished, markDetailed } from "@/features/company-interiors/systems/presence";
import { useDistrictStore } from "../store/districtStore";
import { useWorldStore } from "../store/worldStore";

/** What stands for the buildings whose detailed model is not shown. */
interface DistantView {
  setHidden: (id: string, hide: boolean) => void;
  /** Good enough to look at from afar. Plain blocks are not: they only bridge a missing file. */
  presentable: boolean;
}

/** Shared by the parts below and read once per frame; never React state. */
class LandmarkViews {
  readonly detailed = new Map<string, readonly Mesh[]>();
  /** For buildings with rooms: what shows behind the glass until the rooms are loaded. */
  readonly closed = new Map<string, readonly Mesh[]>();
  distant: DistantView | null = null;
  private readonly shown = new Set<string>();

  // The far landmarks share one draw range. On portrait screens most slices are off-screen.
  // Cull them individually on Low only, where there is no shadow pass to preserve.
  private readonly frustum = new Frustum();
  private readonly projection = new Matrix4();
  private readonly bounds = new Map(LANDMARK_BUILDINGS.map(({ id, center: [x, z], size: [w, d], height }) => [
    id, new Box3(new Vector3(x - w / 2, 0, z - d / 2), new Vector3(x + w / 2, height, z + d / 2)).expandByScalar(1),
  ]));

  update(camera: Camera, tier: QualityProfile["tier"]): void {
    if (tier === "low") {
      camera.updateWorldMatrix(true, false);
      this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }
    for (const building of LANDMARK_BUILDINGS) {
      const { id } = building;
      const meshes = this.detailed.get(id);
      const show = meshes !== undefined && (!this.distant?.presentable || showsDetail(building, camera.position, tier, this.shown.has(id)));
      if (show) this.shown.add(id);
      else this.shown.delete(id);
      meshes?.forEach((mesh) => (mesh.visible = show));
      markDetailed(id, show);
      this.closed.get(id)?.forEach((mesh) => (mesh.visible = show && !isFurnished(id)));
      const outside = tier === "low" && !this.frustum.intersectsBox(this.bounds.get(id)!);
      this.distant?.setHidden(id, show || outside);
    }
  }
}

function setDistant(views: LandmarkViews, view: DistantView | null): void {
  views.distant = view;
}

interface PartProps {
  profile: QualityProfile;
  views: RefObject<LandmarkViews>;
}

/** On High a detailed building casts its own shadow; on Medium its simple version does, at a fraction of the cost. */
const castsDetail = (profile: QualityProfile) => profile.shadows && profile.tier === "high";
const CASTING = /^CA_(Concrete|Stone|Facade|Paint|Metal|Wood|Leaves|LeafTip|Canvas.*|Ink)$/;

function SkylineModel({ profile, views }: PartProps) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.landmarksFar));
  const library = useMaterialLibrary(profile.surfaceDetail);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  useLayoutEffect(() => {
    const shared = views.current;
    const parts = LANDMARK_BUILDINGS.map((b) => {
      const node = scene.getObjectByName(skylineNode(b));
      if (!node) throw new Error(`${b.id}: missing from the skyline model`);
      return { id: b.id, node, position: b.center };
    });
    const skyline = new Skyline(parts, library, { castShadow: profile.shadows, hiddenCast: !castsDetail(profile) });
    groupRef.current?.add(skyline.mesh);
    setDistant(shared, { presentable: true, setHidden: (id, hide) => skyline.setHidden(id, hide) });
    invalidate();
    return () => {
      setDistant(shared, null);
      skyline.dispose();
    };
  }, [scene, library, profile, views, invalidate]);
  return <group ref={groupRef} name="landmarks-far" />;
}

/** Same footprints and heights as the real buildings, so collisions and doors stay valid without the skyline model. */
function SkylineFallback({ views }: Pick<PartProps, "views">) {
  const groupRef = useRef<Group>(null);
  const { body } = useDisposables(() => ({ body: new MeshStandardMaterial({ color: palette.metal, metalness: 0.7, roughness: 0.4 }) }));
  useLayoutEffect(() => {
    const shared = views.current;
    const group = groupRef.current;
    setDistant(shared, {
      presentable: false,
      setHidden: (id, hide) => {
        const block = group?.getObjectByName(`${id}-fallback`);
        if (block) block.visible = !hide;
      },
    });
    return () => setDistant(shared, null);
  }, [views]);
  return (
    <group ref={groupRef} name="landmarks-fallback">
      {LANDMARK_BUILDINGS.map((b) =>
        b.id === "developer-tower" ? (
          <group key={b.id} name={`${b.id}-fallback`}>
            <PlaceholderTower />
          </group>
        ) : (
          <mesh key={b.id} name={`${b.id}-fallback`} position={[b.center[0], b.height / 2, b.center[1]]} material={body} castShadow receiveShadow>
            {b.round ? <cylinderGeometry args={[b.size[0] / 2, b.size[0] / 2, b.height, 32]} /> : <boxGeometry args={[b.size[0], b.height, b.size[1]]} />}
          </mesh>
        ),
      )}
    </group>
  );
}

function DetailedModel({ building, profile, views, onLoaded }: PartProps & { building: LandmarkBuilding; onLoaded: () => void }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS[building.assetId]));
  const library = useMaterialLibrary(profile.surfaceDetail);
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  useLayoutEffect(() => {
    const { detailed, closed } = views.current;
    const options: MergeOptions = { castShadow: castsDetail(profile), casts: (material) => CASTING.test(material), plainFoliage: true };
    const standIn = scene.getObjectByName(`${building.id}-closed`);
    const model = mergeModel(standIn ? scene.getObjectByName(building.id)! : scene, library, options);
    const behind = standIn && mergeModel(standIn, library, { ...options, castShadow: false });
    for (const mesh of [...model.meshes, ...(behind?.meshes ?? [])]) {
      mesh.visible = false; // LandmarkViews decides
      groupRef.current?.add(mesh);
    }
    detailed.set(building.id, model.meshes);
    if (behind) closed.set(building.id, behind.meshes);
    invalidate();
    onLoaded();
    return () => {
      detailed.delete(building.id);
      closed.delete(building.id);
      markDetailed(building.id, false);
      model.dispose();
      behind?.dispose();
    };
  }, [scene, library, profile, views, building, invalidate, onLoaded]);
  return <group ref={groupRef} name={building.id} position={[building.center[0], 0, building.center[1]]} />;
}

/** One building, streamed with its district. If its file fails, the skyline version stays in place and the panel says so. */
function Landmark({ building, profile, views }: PartProps & { building: LandmarkBuilding }) {
  const loaded = useDistrictStore((s) => s.loaded.has(building.districtId));
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const { assetId } = building;
  const onLoaded = useCallback(() => setAssetState(assetId, { status: "loaded" }), [assetId, setAssetState]);
  const onError = useCallback(
    (error: Error) => setAssetState(assetId, { status: "error", message: describeAssetError(error) }),
    [assetId, setAssetState],
  );
  if (!loaded) return null;
  return (
    <ErrorBoundary fallback={null} onError={onError}>
      <Suspense fallback={null}>
        <DetailedModel building={building} profile={profile} views={views} onLoaded={onLoaded} />
      </Suspense>
    </ErrorBoundary>
  );
}

/** The eight Blender-made buildings with a door: detailed near the camera, one shared low-cost model beyond. */
export function Landmarks({ profile }: { profile: QualityProfile }) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const viewsRef = useRef<LandmarkViews>(new LandmarkViews());
  const onError = useCallback(
    (error: Error) => setAssetState("landmarksFar", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  const fallback = useMemo(() => <SkylineFallback views={viewsRef} />, []);
  useFrame(({ camera }) => viewsRef.current.update(camera, profile.tier));
  return (
    <group name="landmarks">
      <ErrorBoundary fallback={fallback} onError={onError}>
        <Suspense fallback={null}>
          <SkylineModel profile={profile} views={viewsRef} />
        </Suspense>
      </ErrorBoundary>
      {LANDMARK_BUILDINGS.map((b) => (
        <Landmark key={b.id} building={b} profile={profile} views={viewsRef} />
      ))}
    </group>
  );
}

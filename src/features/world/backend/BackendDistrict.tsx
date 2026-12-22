import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { Suspense, useCallback, useLayoutEffect, useRef } from "react";
import { BoxGeometry, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Group, type Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { palette } from "@/three/materials/palette";
import { useMaterialLibrary } from "@/three/materials/useMaterialLibrary";
import { useDisposables } from "@/three/utils/useDisposables";
import {
  BACKEND_BOUNDS,
  BACKEND_BUILDINGS,
  BACKEND_PAVING,
  BACKEND_PAVING_HEIGHT,
  BACKEND_PROPS,
  BACKEND_TRACES,
  footprintOf,
  type Rect,
} from "../config/backendDistrict";
import type { QualityProfile } from "../config/quality";
import { useWorldStore } from "../store/worldStore";
import { buildBackendBatches, type BackendBatches, type BackendMaterials } from "./backendBatches";

/** Beyond this distance from the district the lamps, trees and equipment are not drawn, metres. Buildings always are. */
const PROP_REACH: Record<QualityProfile["tier"], number> = { low: 70, medium: 130, high: Infinity };
const NODE_GREEN = "#7fd65a";

/** Distance from the camera to the nearest point of the district on the ground. */
function distanceToDistrict(x: number, z: number): number {
  const dx = Math.max(BACKEND_BOUNDS.minX - x, 0, x - BACKEND_BOUNDS.maxX);
  const dz = Math.max(BACKEND_BOUNDS.minZ - z, 0, z - BACKEND_BOUNDS.maxZ);
  return Math.hypot(dx, dz);
}

/** Flat quads (or thin slabs) over rects, with UVs in metres so the paving maps keep their real scale. */
function slabsOver(rects: readonly Rect[], lift: number, thickness = 0) {
  return mergeGeometries(
    rects.map((r) => {
      const [w, d] = [r.maxX - r.minX, r.maxZ - r.minZ];
      const geometry = thickness > 0 ? new BoxGeometry(w, thickness, d) : new PlaneGeometry(w, d).rotateX(-Math.PI / 2);
      if (thickness === 0) {
        const uv = geometry.getAttribute("uv");
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
      }
      return geometry.translate((r.minX + r.maxX) / 2, lift + thickness / 2, (r.minZ + r.maxZ) / 2);
    }),
  );
}

/** The district's own three materials: the windows and lights take their colour per piece (backendBatches.ts). */
function useBackendMaterials(): BackendMaterials {
  return useDisposables(() => ({
    BK_Body: new MeshStandardMaterial({ name: "BK_Body", vertexColors: true, roughness: 0.72, metalness: 0.05 }),
    BK_Glass: new MeshStandardMaterial({ name: "BK_Glass", vertexColors: true, roughness: 0.16, metalness: 0.55, emissive: "#0a1622" }),
    BK_Glow: new MeshBasicMaterial({ name: "BK_Glow", vertexColors: true, toneMapped: false }),
  }));
}

/** Paving and its lit traces: plain surfaces, drawn with the city's own paving material, darker. */
function Ground({ profile }: { profile: QualityProfile }) {
  const library = useMaterialLibrary(profile.surfaceDetail);
  const { paving, traces, slab, glow } = useDisposables(() => {
    const slab = library.get("CA_Paving").clone();
    slab.color.set("#6d7684");
    return {
      paving: slabsOver(BACKEND_PAVING, BACKEND_PAVING_HEIGHT),
      traces: slabsOver(BACKEND_TRACES, BACKEND_PAVING_HEIGHT, 0.03),
      slab,
      glow: new MeshBasicMaterial({ color: NODE_GREEN, toneMapped: false }),
    };
  });
  return (
    <>
      <mesh name="backend-paving" geometry={paving} material={slab} receiveShadow />
      <mesh name="backend-traces" geometry={traces} material={glow} />
    </>
  );
}

/** The name on the Node.js Building: above the door and high on its south face. */
function NodeSigns() {
  const tower = BACKEND_BUILDINGS[0]!;
  const front = tower.z + footprintOf(tower)[1] / 2 + 0.06;
  return (
    <group name="nodejs-signs">
      <Text font={fontUrl} position={[tower.x, 6.2, front]} fontSize={1.5} color={NODE_GREEN} anchorX="center" anchorY="middle" outlineWidth={0.04} outlineColor={palette.void}>
        Node.js
      </Text>
      <Text font={fontUrl} position={[tower.x, tower.height - 4, front]} fontSize={2.6} color={NODE_GREEN} anchorX="center" anchorY="middle" outlineWidth={0.06} outlineColor={palette.void}>
        Node.js
      </Text>
    </group>
  );
}

function showAll(meshes: readonly Mesh[], visible: boolean): void {
  for (const mesh of meshes) mesh.visible = visible;
}

function setShadows(meshes: readonly Mesh[], cast: boolean): void {
  for (const mesh of meshes) mesh.castShadow = cast && mesh.name.endsWith("BK_Body");
}

function Pieces({ profile, onLoaded }: { profile: QualityProfile; onLoaded: () => void }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.backendDistrict));
  const materials = useBackendMaterials();
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  const props = useRef<BackendBatches | null>(null);

  useLayoutEffect(() => {
    const buildings = buildBackendBatches(scene, BACKEND_BUILDINGS, materials, "backend-building");
    const furniture = buildBackendBatches(scene, BACKEND_PROPS, materials, "backend-prop");
    setShadows(buildings.meshes, profile.shadows);
    // Small things cast shadows only on High: on Medium they would cost a shadow pass for a few pixels.
    setShadows(furniture.meshes, profile.shadows && profile.tier === "high");
    props.current = furniture;
    groupRef.current?.add(...buildings.meshes, ...furniture.meshes);
    invalidate();
    onLoaded();
    return () => {
      props.current = null;
      buildings.dispose();
      furniture.dispose();
    };
  }, [scene, materials, profile.shadows, profile.tier, invalidate, onLoaded]);

  const reach = PROP_REACH[profile.tier];
  useFrame(({ camera }) => {
    const visible = distanceToDistrict(camera.position.x, camera.position.z) < reach;
    showAll(props.current?.meshes ?? [], visible);
  });

  return <group ref={groupRef} name="backend-pieces" />;
}

/** Plain blocks where the buildings stand, so the skyline and the colliders still agree when the file fails. */
function PiecesFallback() {
  const { geometry, material } = useDisposables(() => ({
    geometry: mergeGeometries(
      BACKEND_BUILDINGS.map((b) => {
        const [w, d] = footprintOf(b);
        return new BoxGeometry(w, b.height, d).translate(b.x, b.height / 2, b.z);
      }),
    ),
    material: new MeshStandardMaterial({ color: palette.metal, metalness: 0.7, roughness: 0.4 }),
  }));
  return <mesh name="backend-fallback" geometry={geometry} material={material} castShadow receiveShadow />;
}

/**
 * The Backend District: its paving, its towers and the Node.js Building, its lamps, trees and equipment.
 * Always present, like the rest of the skyline; only the small things are left out with distance.
 */
export function BackendDistrict({ profile }: { profile: QualityProfile }) {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onLoaded = useCallback(() => setAssetState("backendDistrict", { status: "loaded" }), [setAssetState]);
  const onError = useCallback(
    (error: Error) => setAssetState("backendDistrict", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  return (
    <group name="backend-district">
      <Suspense fallback={null}>
        <Ground key={profile.surfaceDetail} profile={profile} />
      </Suspense>
      <ErrorBoundary fallback={<PiecesFallback />} onError={onError}>
        <Suspense fallback={null}>
          <Pieces profile={profile} onLoaded={onLoaded} />
        </Suspense>
      </ErrorBoundary>
      <NodeSigns />
    </group>
  );
}

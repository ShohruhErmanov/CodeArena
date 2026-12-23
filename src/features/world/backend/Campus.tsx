import { Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { useLayoutEffect, useRef } from "react";
import { MeshBasicMaterial, PlaneGeometry, RingGeometry, type BufferGeometry, type Group, type Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { useDisposables } from "@/three/utils/useDisposables";
import { COURTYARDS, type Courtyard, type Inlay } from "../config/backendCampus";
import { BACKEND_PAVING_HEIGHT } from "../config/backendDistrict";
import type { QualityProfile } from "../config/quality";
import { buildBackendBatches, type BackendMaterials } from "./backendBatches";
import { useBackendMaterials } from "./useBackendMaterials";

/** A courtyard is drawn while the camera is this near its middle, metres. */
const REACH: Record<QualityProfile["tier"], number> = { low: 38, medium: 65, high: 90 };
const INLAY_WIDTH = 0.12;
/** Above the paving, clear of depth fighting at the distances a courtyard is seen from. */
const INLAY_HEIGHT = BACKEND_PAVING_HEIGHT + 0.025;

function inlayGeometry(inlay: Inlay): BufferGeometry {
  if (inlay.kind === "ring") {
    return new RingGeometry(inlay.radius - INLAY_WIDTH, inlay.radius, inlay.sides, 1).rotateX(-Math.PI / 2).translate(inlay.x, INLAY_HEIGHT, inlay.z);
  }
  return new PlaneGeometry(inlay.maxX - inlay.minX, inlay.maxZ - inlay.minZ)
    .rotateX(-Math.PI / 2)
    .translate((inlay.minX + inlay.maxX) / 2, INLAY_HEIGHT, (inlay.minZ + inlay.maxZ) / 2);
}

/** Lit lines in the paving, one mesh per courtyard. */
function Inlays({ yard }: { yard: Courtyard }) {
  const { geometry, material } = useDisposables(() => ({
    geometry: mergeGeometries(yard.inlays.map(inlayGeometry)),
    material: new MeshBasicMaterial({ color: yard.color, toneMapped: false }),
  }));
  return <mesh name={`campus-inlays-${yard.id}`} geometry={geometry} material={material} />;
}

function setShadows(meshes: readonly Mesh[], cast: boolean): void {
  for (const mesh of meshes) mesh.castShadow = cast && mesh.name.endsWith("BK_Body");
}

function setVisible(group: Group | null, visible: boolean): void {
  if (group) group.visible = visible;
}

interface CourtyardProps {
  yard: Courtyard;
  profile: QualityProfile;
  materials: BackendMaterials;
}

function CourtyardGroup({ yard, profile, materials }: CourtyardProps) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.backendDistrict));
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);
  const casts = profile.shadows && profile.tier === "high";

  useLayoutEffect(() => {
    const batches = buildBackendBatches(scene, yard.placements, materials, `campus-${yard.id}`);
    setShadows(batches.meshes, casts);
    groupRef.current?.add(...batches.meshes);
    invalidate();
    return batches.dispose;
  }, [scene, yard, materials, casts, invalidate]);

  const reach = REACH[profile.tier];
  useFrame(({ camera }) => setVisible(groupRef.current, Math.hypot(camera.position.x - yard.center[0], camera.position.z - yard.center[1]) < reach));

  return (
    <group ref={groupRef} name={`campus-${yard.id}`}>
      {yard.inlays.length > 0 && <Inlays yard={yard} />}
      {yard.signs.map((sign) => (
        <Text
          key={sign.text}
          font={fontUrl}
          position={[sign.x, sign.y, sign.z]}
          rotation-x={sign.tilt}
          fontSize={sign.size}
          lineHeight={1.25}
          color={yard.color}
          textAlign={sign.centred ? "center" : "left"}
          material-toneMapped={false}
          anchorX="center"
          anchorY="middle"
        >
          {sign.text}
        </Text>
      ))}
    </group>
  );
}

/**
 * The developer campus on the ground of the Backend District (config/backendCampus.ts). Each courtyard is merged into
 * one mesh per surface and left out as a whole when the camera is far from it.
 */
export function Campus({ profile }: { profile: QualityProfile }) {
  const materials = useBackendMaterials();
  return (
    <group name="backend-campus">
      {COURTYARDS.map((yard) => (
        <CourtyardGroup key={yard.id} yard={yard} profile={profile} materials={materials} />
      ))}
    </group>
  );
}

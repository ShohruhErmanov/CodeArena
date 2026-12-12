import { Suspense, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { MeshBasicMaterial, MeshStandardMaterial, Object3D, type InstancedMesh } from "three";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { GLBModel } from "@/three/loaders/GLBModel";
import { assetUrl, describeAssetError, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";
import { BUILDINGS } from "../config/buildings";
import { DISTRICTS } from "../config/districts";
import { useWorldStore } from "../store/worldStore";

const URL = assetUrl(MODEL_ASSETS.techDistrict);
const TECH = DISTRICTS.tech;

/** Lamp posts along the district's two walkways (deterministic, instanced). */
function lampPositions(): Array<[number, number]> {
  const points: Array<[number, number]> = [];
  for (let x = 38; x <= 120; x += 12) points.push([x, -68], [x, -76]);
  for (let z = -40; z >= -120; z -= 12) points.push([74, z], [82, z]);
  return points.filter(([x, z]) =>
    BUILDINGS.every((b) => Math.abs(x - b.center[0]) > b.size[0] / 2 + 2 || Math.abs(z - b.center[1]) > b.size[1] / 2 + 2),
  );
}

function StreetLamps() {
  const posts = useRef<InstancedMesh>(null);
  const heads = useRef<InstancedMesh>(null);
  const points = useMemo(() => lampPositions(), []);
  const materials = useDisposables(() => ({
    post: new MeshStandardMaterial({ color: palette.metal, metalness: 0.9, roughness: 0.35 }),
    head: new MeshBasicMaterial({ color: palette.electricBlue, toneMapped: false }),
  }));

  useLayoutEffect(() => {
    const dummy = new Object3D();
    points.forEach(([x, z], i) => {
      dummy.position.set(x, 2.2, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      posts.current?.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 4.5, z);
      dummy.updateMatrix();
      heads.current?.setMatrixAt(i, dummy.matrix);
    });
    for (const mesh of [posts.current, heads.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [points]);

  return (
    <group name="tech-street-lamps">
      <instancedMesh ref={posts} args={[undefined, materials.post, points.length]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 4.4, 6]} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, materials.head, points.length]}>
        <boxGeometry args={[0.6, 0.12, 0.25]} />
      </instancedMesh>
    </group>
  );
}

function DistrictFloor() {
  const bounds = TECH.bounds;
  const materials = useDisposables(() => ({
    paving: new MeshStandardMaterial({ color: "#151b29", roughness: 0.85, metalness: 0.1 }),
    walkway: new MeshStandardMaterial({ color: "#232c40", roughness: 0.6, metalness: 0.25 }),
    edge: new MeshBasicMaterial({ color: palette.electricBlueSoft, toneMapped: false }),
  }));
  if (bounds.kind !== "rect") return null;
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  return (
    <group name="tech-floor">
      <mesh position={[cx, 0.01, cz]} rotation-x={-Math.PI / 2} material={materials.paving} receiveShadow>
        <planeGeometry args={[w, d]} />
      </mesh>
      {/* Two crossing walkways: east-west and north-south through the district centre. */}
      <mesh position={[cx, 0.03, -72]} material={materials.walkway} receiveShadow>
        <boxGeometry args={[w, 0.04, 6]} />
      </mesh>
      <mesh position={[78, 0.03, cz]} material={materials.walkway} receiveShadow>
        <boxGeometry args={[6, 0.04, d]} />
      </mesh>
      {/* Glowing walkway edges: wayfinding at street level. */}
      {[-75.1, -68.9].map((z) => (
        <mesh key={z} position={[cx, 0.06, z]} material={materials.edge}>
          <boxGeometry args={[w, 0.02, 0.12]} />
        </mesh>
      ))}
      {[74.9, 81.1].map((x) => (
        <mesh key={x} position={[x, 0.06, cz]} material={materials.edge}>
          <boxGeometry args={[0.12, 0.02, d]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The Tech District: Blender-made buildings (one GLB, three named nodes), plus
 * paving, walkways and instanced street lamps built in code. Mounted only while
 * the player is near (see DistrictStreaming); unmounting releases the GLB.
 */
export function TechDistrict() {
  const setAssetState = useWorldStore((s) => s.setAssetState);
  const onLoaded = useCallback(() => setAssetState("techDistrict", { status: "loaded" }), [setAssetState]);
  const onError = useCallback(
    (error: Error) => setAssetState("techDistrict", { status: "error", message: describeAssetError(error) }),
    [setAssetState],
  );
  return (
    <group name="tech-district">
      <DistrictFloor />
      <StreetLamps />
      <ErrorBoundary fallback={<TechDistrictFallback />} onError={onError}>
        <Suspense fallback={null}>
          <GLBModel url={URL} onLoaded={onLoaded} />
        </Suspense>
      </ErrorBoundary>
    </group>
  );
}

/** Same footprints as the GLB, so collisions and interactions stay valid if the model fails. */
function TechDistrictFallback() {
  const { body } = useDisposables(() => ({ body: new MeshStandardMaterial({ color: palette.metal, metalness: 0.7, roughness: 0.4 }) }));
  return (
    <group name="tech-district-fallback">
      {BUILDINGS.filter((b) => b.districtId === "tech").map((b) => (
        <mesh key={b.id} position={[b.center[0], b.height / 2, b.center[1]]} material={body} castShadow receiveShadow>
          <boxGeometry args={[b.size[0], b.height, b.size[1]]} />
        </mesh>
      ))}
    </group>
  );
}

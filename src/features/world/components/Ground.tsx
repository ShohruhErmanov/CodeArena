import { Suspense } from "react";
import { PlaneGeometry, type MeshStandardMaterial } from "three";
import { createLibraryMaterial, type SurfaceDetail } from "@/three/materials/materialLibrary";
import { useMaterialLibrary, useMaterialLibraryCleanup } from "@/three/materials/useMaterialLibrary";
import { useDisposables } from "@/three/utils/useDisposables";
import { CITY_EDGE } from "../openworld/plan";
import { addMeadowVariation } from "./grassMaterial";

/** The old city's square. Around it the open world has ground of its own (openworld/terrainGeometry.ts). */
const GROUND_SIZE = CITY_EDGE * 2;

/** Ground plane with UVs in metres, so the shared surface maps keep their real scale. */
function createGroundGeometry(): PlaneGeometry {
  const geometry = new PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * GROUND_SIZE, uv.getY(i) * GROUND_SIZE);
  return geometry;
}

function GroundPlane({ material }: { material: MeshStandardMaterial }) {
  const { geometry } = useDisposables(() => ({ geometry: createGroundGeometry() }));
  return <mesh rotation-x={-Math.PI / 2} receiveShadow geometry={geometry} material={material} />;
}

function TexturedGround({ detail }: { detail: SurfaceDetail }) {
  const library = useMaterialLibrary(detail);
  // Its own copy: the variation must not reach other uses of the shared material.
  const { material } = useDisposables(() => ({ material: addMeadowVariation(library.get("CA_Grass").clone()) }));
  return <GroundPlane material={material} />;
}

function FlatGround() {
  const { material } = useDisposables(() => ({ material: createLibraryMaterial("CA_Grass", null) }));
  return <GroundPlane material={material} />;
}

/** Grass under the whole city; streets and plots lie on top. Shows the flat library colour until the surface maps arrive. */
export function Ground({ detail }: { detail: SurfaceDetail }) {
  useMaterialLibraryCleanup(detail);
  return (
    <Suspense fallback={<FlatGround />}>
      <TexturedGround key={detail} detail={detail} />
    </Suspense>
  );
}

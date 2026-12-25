import { useLayoutEffect, useRef } from "react";
import { DoubleSide, Matrix4, MeshBasicMaterial, RingGeometry, type InstancedMesh } from "three";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDisposables } from "@/three/utils/useDisposables";
import { VENUE_IDS } from "../venues";

/** A golden ring on the pavement at every place of the economy: one draw call, nothing to do per frame, nothing to bump into. */
export function VenueMarkers({ world }: { world: CollisionWorld }) {
  const mesh = useRef<InstancedMesh>(null);
  const { ring, gold } = useDisposables(() => {
    const geometry = new RingGeometry(0.85, 1.1, 40);
    geometry.rotateX(-Math.PI / 2);
    return { ring: geometry, gold: new MeshBasicMaterial({ color: "#ffc93c", transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
  });
  useLayoutEffect(() => {
    const target = mesh.current;
    if (!target) return;
    const at = new Matrix4();
    VENUE_IDS.forEach((id, i) => {
      const [x, z] = LOCATIONS_BY_ID.get(id)!.point;
      target.setMatrixAt(i, at.makeTranslation(x, visualGroundHeight(world, x, z) + 0.06, z));
    });
    target.instanceMatrix.needsUpdate = true;
    target.computeBoundingSphere();
  }, [world]);
  return <instancedMesh ref={mesh} name="venue-markers" args={[ring, gold, VENUE_IDS.length]} renderOrder={2} />;
}

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ConeGeometry, DoubleSide, MeshBasicMaterial, RingGeometry, type Group } from "three";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDisposables } from "@/three/utils/useDisposables";
import { objectiveOf } from "../objective";
import { currentStep, useCareerStore } from "../store";

const HEIGHT = 2.75;

/** A ring on the ground and an arrow above the place the current mission leads to. Nothing to bump into. */
export function ObjectiveMarker({ world, still }: { world: CollisionWorld; still: boolean }) {
  const step = useCareerStore((s) => currentStep(s.tutorial));
  const arrow = useRef<Group>(null);
  const { ring, cone, paint } = useDisposables(() => {
    const flat = new RingGeometry(1.25, 1.5, 48);
    flat.rotateX(-Math.PI / 2);
    const tip = new ConeGeometry(0.17, 0.36, 4);
    tip.rotateX(Math.PI);
    return { ring: flat, cone: tip, paint: new MeshBasicMaterial({ color: "#a78bfa", transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
  });
  const at = useMemo(() => {
    const target = objectiveOf(step);
    return target && ([target.x, visualGroundHeight(world, target.x, target.z), target.z] as const);
  }, [step, world]);
  useFrame(({ clock }) => {
    if (!still) arrow.current?.position.setY(HEIGHT + Math.sin(clock.elapsedTime * 2.4) * 0.1);
  });
  if (!at) return null;
  return (
    <group name="objective" position={[...at]}>
      <mesh geometry={ring} material={paint} position-y={0.07} renderOrder={2} />
      <group ref={arrow} position-y={HEIGHT}>
        <mesh geometry={cone} material={paint} renderOrder={2} />
      </group>
    </group>
  );
}

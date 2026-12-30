import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { ConeGeometry, DoubleSide, MeshBasicMaterial, RingGeometry, type Group } from "three";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { useComputerStore } from "@/features/interiors/computers/computerStore";
import { FLOOR_Y } from "@/features/interiors/room";
import type { InteriorId } from "@/features/interiors/types";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDisposables } from "@/three/utils/useDisposables";
import { objectiveOf } from "../objective";
import { roomObjective } from "../roomObjective";
import { currentStep, useCareerStore } from "../store";

interface MarkerProps {
  at: readonly [number, number, number];
  /** Of the ring, metres. */
  radius: number;
  height: number;
  still: boolean;
}

/** A ring on the ground and an arrow above it. Nothing to bump into. */
function Marker({ at, radius, height, still }: MarkerProps) {
  const arrow = useRef<Group>(null);
  const { ring, cone, paint } = useDisposables(() => {
    const flat = new RingGeometry(0.83, 1, 48);
    flat.rotateX(-Math.PI / 2);
    const tip = new ConeGeometry(0.17, 0.36, 4);
    tip.rotateX(Math.PI);
    return { ring: flat, cone: tip, paint: new MeshBasicMaterial({ color: "#a78bfa", transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }) };
  });
  useFrame(({ clock }) => {
    if (!still) arrow.current?.position.setY(height + Math.sin(clock.elapsedTime * 2.4) * 0.1);
  });
  return (
    <group name="objective" position={[...at]}>
      <mesh geometry={ring} material={paint} position-y={0.07} scale={radius} renderOrder={2} />
      <group ref={arrow} position-y={height}>
        <mesh geometry={cone} material={paint} renderOrder={2} />
      </group>
    </group>
  );
}

/** Marks the place of the city the current mission leads to. */
export function ObjectiveMarker({ world, still }: { world: CollisionWorld; still: boolean }) {
  const step = useCareerStore((s) => currentStep(s.tutorial));
  const at = useMemo(() => {
    const target = objectiveOf(step);
    return target && ([target.x, visualGroundHeight(world, target.x, target.z), target.z] as const);
  }, [step, world]);
  return at && <Marker at={at} radius={1.5} height={2.75} still={still} />;
}

/** The same at home: the computer, or the door. */
export function RoomMarker({ id, still }: { id: InteriorId; still: boolean }) {
  const step = useCareerStore((s) => currentStep(s.tutorial));
  const sitting = useComputerStore((s) => s.phase !== "idle");
  const at = sitting ? null : roomObjective(id, step);
  return at && <Marker at={[at[0], FLOOR_Y, at[1]]} radius={0.55} height={2.15} still={still} />;
}

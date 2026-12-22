import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import type { Group } from "three";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { recordVehiclePose, type CharacterRuntime } from "@/features/character/runtime";
import { createVehicleLoop, restoreVehicleLoop, runVehicleFrame } from "../systems/vehicleLoop";

/**
 * Mounts the vehicle game loop in explore mode. It runs before the character and the cameras each frame
 * (priority -1), so the car, the player's node and the driver's pose are settled before anything reads them.
 */
export function VehicleSystem({ runtime, world, nodeRef }: { runtime: CharacterRuntime; world: CollisionWorld; nodeRef: RefObject<Group | null> }) {
  const loop = useRef(createVehicleLoop());

  useEffect(() => {
    restoreVehicleLoop(loop.current);
    return () => recordVehiclePose(runtime, null);
  }, [runtime]);

  useFrame((_, delta) => runVehicleFrame(loop.current, runtime, world, nodeRef.current, delta), -1);

  return null;
}

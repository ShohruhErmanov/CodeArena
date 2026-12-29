import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import type { Group } from "three";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { recordVehiclePose, type CharacterRuntime } from "@/features/character/runtime";
import { createScooterLoop, runScooterFrame } from "../systems/scooterLoop";

/**
 * Mounts the scooter's loop in explore mode: after the cars (priority -1), which clear the pose of whoever is on foot, and
 * before the player on foot and the camera (0). A ride goes on after the canvas was replaced.
 */
export function ScooterSystem({ runtime, world, nodeRef }: { runtime: CharacterRuntime; world: CollisionWorld; nodeRef: RefObject<Group | null> }) {
  const loop = useRef(createScooterLoop());

  useEffect(() => () => recordVehiclePose(runtime, null), [runtime]);
  useFrame((_, delta) => runScooterFrame(loop.current, runtime, world, nodeRef.current, delta), -0.5);

  return null;
}

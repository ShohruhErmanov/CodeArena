import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { getBuilding } from "../config/buildings";

/** A drag to turn the camera is not a click, pixels. */
const DRAG = 6;
/** Farther away a click is more likely meant for something nearer, metres. */
const REACH = 70;

/**
 * Clicking the Express.js Building opens the same panel as pressing E at its door. The building itself is part of a
 * merged mesh (backendBatches.ts), so an invisible box of its size takes the click.
 */
export function ExpressBuildingClick() {
  const open = useInteractionStore((s) => s.open);
  const onFoot = useVehicleStore((s) => s.phase === "onFoot");
  const outside = useInteriorStore((s) => s.insideId === null && s.phase === "idle");
  const enabled = useCameraStore((s) => s.mode === "explore") && onFoot && outside;
  const [hovered, setHovered] = useState(false);
  const pointing = hovered && enabled;

  useEffect(() => {
    if (!pointing) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [pointing]);

  const { id, center, size, height } = getBuilding("expressjs-building");
  const onClick = (event: ThreeEvent<MouseEvent>) => {
    if (!enabled || event.delta > DRAG || event.distance > REACH) return;
    event.stopPropagation();
    open(id);
  };

  return (
    <mesh
      name="expressjs-building-click"
      position={[center[0], height / 2, center[1]]}
      visible={false}
      onClick={onClick}
      onPointerOver={(event) => setHovered(event.distance <= REACH)}
      onPointerOut={() => setHovered(false)}
    >
      <boxGeometry args={[size[0], height, size[1]]} />
    </mesh>
  );
}

import { useEffect, useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { palette } from "@/three/materials/palette";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useWorldStore } from "../store/worldStore";

/** Podium and shaft: what a click can hit, whichever version of the building is drawn. */
const HIT_BOXES = [
  { y: 3, size: [20, 6, 20] },
  { y: 32, size: [12.6, 52, 12.6] },
] as const;

/** Tour-mode behaviour of the Developer Tower: clicking it flies the camera there. Its model is drawn by Landmarks. */
export function DeveloperTower() {
  const goTo = useWorldStore((s) => s.goTo);
  const isActive = useWorldStore((s) => s.activeLocation === "tower");
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  // Explore mode: the tower is entered with E at its door, and drags that end over it are camera orbits, not clicks.
  const exploring = useCameraStore((s) => s.mode === "explore");
  const onClick = (event: ThreeEvent<MouseEvent>) => {
    if (exploring) return;
    event.stopPropagation();
    goTo("tower");
  };

  return (
    <group name="developer-tower-click">
      <group
        onClick={onClick}
        onPointerOver={(event) => {
          if (exploring) return;
          event.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {HIT_BOXES.map(({ y, size }) => (
          <mesh key={y} position={[0, y, 0]} visible={false}>
            <boxGeometry args={[...size]} />
          </mesh>
        ))}
      </group>

      {/* Selection ring: shows hover/focus without touching the building's materials. */}
      <mesh position={[0, 0.34, 0]} rotation-x={-Math.PI / 2} visible={!exploring && (hovered || isActive)}>
        <ringGeometry args={[13.2, 13.8, 96]} />
        <meshBasicMaterial color={hovered ? palette.violet : palette.electricBlue} toneMapped={false} />
      </mesh>
    </group>
  );
}

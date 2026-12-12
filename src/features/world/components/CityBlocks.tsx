import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, MeshBasicMaterial, MeshStandardMaterial, Object3D, type InstancedMesh } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";
import { generateCityBlocks } from "./cityLayout";

interface CityBlocksProps {
  count: number;
  castShadow: boolean;
}

const ACCENT_COLORS = [new Color(palette.electricBlueSoft), new Color(palette.violetSoft)] as const;

/**
 * Placeholder district: every block body is one InstancedMesh (1 draw call) and every
 * thin glowing roofline is a second InstancedMesh (1 draw call), whatever the count.
 * Rooflines stay thin and use the soft accents so the Developer Tower remains the focal point.
 */
export function CityBlocks({ count, castShadow }: CityBlocksProps) {
  const bodies = useRef<InstancedMesh>(null);
  const rooflines = useRef<InstancedMesh>(null);
  const blocks = useMemo(() => generateCityBlocks(count), [count]);

  const materials = useDisposables(() => ({
    body: new MeshStandardMaterial({ color: palette.charcoal, roughness: 0.45, metalness: 0.6 }),
    // Unlit: instance colours tint it directly (emissive would ignore instanceColor).
    roofline: new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
  }));

  useLayoutEffect(() => {
    const bodyMesh = bodies.current;
    const lineMesh = rooflines.current;
    if (!bodyMesh || !lineMesh) return;
    const dummy = new Object3D();
    blocks.forEach((block, index) => {
      dummy.position.set(block.x, block.height / 2, block.z);
      dummy.scale.set(block.width, block.height, block.depth);
      dummy.updateMatrix();
      bodyMesh.setMatrixAt(index, dummy.matrix);

      dummy.position.set(block.x, block.height - 0.7, block.z);
      dummy.scale.set(block.width + 0.16, 0.22, block.depth + 0.16);
      dummy.updateMatrix();
      lineMesh.setMatrixAt(index, dummy.matrix);
      lineMesh.setColorAt(index, ACCENT_COLORS[block.accent]);
    });
    bodyMesh.count = blocks.length;
    lineMesh.count = blocks.length;
    bodyMesh.instanceMatrix.needsUpdate = true;
    lineMesh.instanceMatrix.needsUpdate = true;
    if (lineMesh.instanceColor) lineMesh.instanceColor.needsUpdate = true;
    bodyMesh.computeBoundingSphere();
    lineMesh.computeBoundingSphere();
  }, [blocks]);

  return (
    <group name="placeholder-city-blocks">
      <instancedMesh
        ref={bodies}
        args={[undefined, materials.body, Math.max(blocks.length, 1)]}
        castShadow={castShadow}
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <instancedMesh ref={rooflines} args={[undefined, materials.roofline, Math.max(blocks.length, 1)]}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
    </group>
  );
}

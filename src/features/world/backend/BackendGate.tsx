import { Text } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { useLayoutEffect, useRef } from "react";
import type { Group } from "three";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { GATE, GATE_SIGN } from "../config/backendGate";
import { buildBackendBatches } from "./backendBatches";
import { useBackendMaterials } from "./useBackendMaterials";

/** The arch over the avenue at the entrance of the Backend District, its name readable from both sides. */
export function BackendGate({ shadows }: { shadows: boolean }) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.backendDistrict));
  const materials = useBackendMaterials();
  const invalidate = useThree((s) => s.invalidate);
  const groupRef = useRef<Group>(null);

  useLayoutEffect(() => {
    const batches = buildBackendBatches(scene, [GATE], materials, "backend-gate");
    for (const mesh of batches.meshes) mesh.castShadow = shadows && mesh.name.endsWith("BK_Body");
    groupRef.current?.add(...batches.meshes);
    invalidate();
    return batches.dispose;
  }, [scene, materials, shadows, invalidate]);

  return (
    <group ref={groupRef} name="backend-gate">
      {[1, -1].map((side) => (
        <Text
          key={side}
          font={fontUrl}
          position={[GATE.x, GATE_SIGN.y, GATE.z + side * GATE_SIGN.offset]}
          rotation-y={side > 0 ? 0 : Math.PI}
          fontSize={GATE_SIGN.size}
          letterSpacing={GATE_SIGN.letterSpacing}
          color="#f3fff0"
          anchorX="center"
          anchorY="middle"
          material-toneMapped={false}
        >
          {GATE_SIGN.text}
        </Text>
      ))}
    </group>
  );
}

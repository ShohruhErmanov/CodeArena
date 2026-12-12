import { Billboard, Text } from "@react-three/drei";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { palette } from "@/three/materials/palette";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";

/**
 * Floating district names. The font is the app's own Chakra Petch file (bundled,
 * no CDN fetch). Placeholder districts say so in the label itself.
 */
export function DistrictLabels() {
  return (
    <group name="district-labels">
      {DISTRICT_ORDER.filter((id) => id !== "central-plaza").map((id) => {
        const district = DISTRICTS[id];
        const [x, z] = district.position;
        const placeholder = district.status === "placeholder";
        return (
          <Billboard key={id} position={[x, placeholder ? 26 : 34, z]}>
            <Text font={fontUrl} fontSize={3.2} color="#e6ecfa" anchorX="center" anchorY="bottom" outlineWidth={0.06} outlineColor={palette.void}>
              {district.name}
            </Text>
            <Text
              font={fontUrl}
              position={[0, -0.6, 0]}
              fontSize={1.6}
              color={placeholder ? palette.violet : palette.electricBlue}
              anchorX="center"
              anchorY="top"
            >
              {placeholder ? `In development: Phase ${district.plannedPhase}` : "Open"}
            </Text>
          </Billboard>
        );
      })}
    </group>
  );
}

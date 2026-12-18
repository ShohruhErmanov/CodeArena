import { Billboard, Text } from "@react-three/drei";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import cyrillicFontUrl from "@fontsource/ibm-plex-sans/files/ibm-plex-sans-cyrillic-600-normal.woff?url";
import { configureTextBuilder } from "troika-three-text";
import { useT } from "@/i18n";
import { districtName } from "@/i18n/world";
import { palette } from "@/three/materials/palette";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";

/*
 * Labels use the app's own Chakra Petch (Latin, digits, ʻ and ʼ). It has no Cyrillic, and
 * troika-three-text 0.52 takes one font per text, so Russian letters come from troika's
 * default font: the bundled IBM Plex Sans Cyrillic file. Troika picks per character (label
 * font, then default), so nothing is fetched from its CDN. This must run before the first
 * text is built; the module loads with the 3D chunk, before any label renders.
 */
configureTextBuilder({ defaultFontURL: cyrillicFontUrl });

/** Floating district names, in the interface language. Placeholder districts say so in the label itself. */
export function DistrictLabels() {
  const t = useT();
  return (
    <group name="district-labels">
      {DISTRICT_ORDER.filter((id) => id !== "central-plaza").map((id) => {
        const district = DISTRICTS[id];
        const [x, z] = district.position;
        const placeholder = district.status === "placeholder";
        return (
          <Billboard key={id} position={[x, placeholder ? 26 : 34, z]}>
            <Text font={fontUrl} fontSize={3.2} color="#e6ecfa" anchorX="center" anchorY="bottom" outlineWidth={0.06} outlineColor={palette.void}>
              {districtName(t, id)}
            </Text>
            <Text
              font={fontUrl}
              position={[0, -0.6, 0]}
              fontSize={1.6}
              color={placeholder ? palette.violet : palette.electricBlue}
              anchorX="center"
              anchorY="top"
            >
              {placeholder ? t("world.inDevelopment", { phase: district.plannedPhase ?? 0 }) : t("world.open")}
            </Text>
          </Billboard>
        );
      })}
    </group>
  );
}

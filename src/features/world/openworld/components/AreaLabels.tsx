import { Billboard, Text } from "@react-three/drei";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { useT } from "@/i18n";
import { areaName } from "@/i18n/world";
import { palette } from "@/three/materials/palette";
import { AREA_ORDER, AREAS, type AreaId } from "../areas";
import { baseHeight } from "../terrain";

/** Height above the entrance to an area: over its trees, or over its houses. */
const HEIGHT: Partial<Record<AreaId, number>> = { business: 44, residential: 26 };

/** The names of the new areas, over their entrances. */
export function AreaLabels() {
  const t = useT();
  return (
    <group name="area-labels">
      {AREA_ORDER.map((id) => {
        const { entry: [x, z], entryYaw } = AREAS[id];
        const [lx, lz] = [x + Math.sin(entryYaw) * 40, z + Math.cos(entryYaw) * 40];
        return (
          <Billboard key={id} position={[lx, baseHeight(lx, lz) + (HEIGHT[id] ?? 17), lz]}>
            <Text font={fontUrl} fontSize={3} color="#e6ecfa" anchorX="center" anchorY="bottom" outlineWidth={0.06} outlineColor={palette.void}>
              {areaName(t, id)}
            </Text>
          </Billboard>
        );
      })}
    </group>
  );
}

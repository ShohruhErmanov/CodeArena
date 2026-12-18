import { Text } from "@react-three/drei";
import fontUrl from "@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff?url";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import { useT } from "@/i18n";
import { palette } from "@/three/materials/palette";
import { useCatalogStore } from "../catalogStore";
import { BUILDING } from "../config/layout";
import { buildFrontendCity } from "../model";
import { nearestLessons } from "../visuals";

/** Name plates are written only on the nearest buildings (within 26 m): each one is a draw call. */
const CHECK_INTERVAL = 0.5;

/**
 * The lesson number and title on the name panel above each nearby door, in the interface
 * language. Titles come from the Practice API; without a catalogue the plate says "Lesson n".
 * Uses the district labels' fonts (Chakra Petch with ʻ ʼ; Cyrillic from the configured default).
 */
export function LessonSigns({ limit }: { limit: number }) {
  const t = useT();
  const catalog = useCatalogStore((s) => s.catalog);
  const city = useMemo(() => buildFrontendCity(catalog), [catalog]);
  const [near, setNear] = useState<number[]>([]);
  const timer = useRef(CHECK_INTERVAL);
  useFrame(({ camera }, delta) => {
    timer.current += delta;
    if (timer.current < CHECK_INTERVAL) return;
    timer.current = 0;
    const next = nearestLessons(camera.position.x, camera.position.z, limit);
    setNear((previous) => (previous.length === next.length && previous.every((n, i) => n === next[i]) ? previous : next));
  });

  return (
    <group name="lesson-signs">
      {near.map((lesson) => {
        const building = city.byLesson.get(lesson);
        if (!building) return null;
        const { plot } = building;
        const out = BUILDING.depth / 2 + 0.11;
        const title = building.lesson?.title ?? null;
        return (
          <Text
            key={lesson}
            font={fontUrl}
            position={[plot.x + plot.front[0] * out, 3.16, plot.z + plot.front[1] * out]}
            rotation={[0, plot.yaw, 0]}
            fontSize={0.17}
            lineHeight={1.1}
            maxWidth={2.95}
            textAlign="center"
            anchorX="center"
            anchorY="middle"
            color="#e6ecfa"
            outlineWidth={0.008}
            outlineColor={palette.void}
          >
            {title ? `${lesson} · ${title}` : t("frontendCity.lessonN", { n: lesson })}
          </Text>
        );
      })}
    </group>
  );
}

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Color, Vector4, type Group } from "three";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { currentLighting } from "@/three/lighting/lightingConfig";
import { getBuilding } from "../../config/buildings";
import type { QualityProfile } from "../../config/quality";
import { useCalendar } from "../calendarStore";
import { climate, shareOf } from "../climateState";
import { FallingMesh } from "./fallingMesh";

/** The most particles of each kind. */
const MOST: Record<QualityProfile["tier"], { rain: number; snow: number; leaves: number }> = {
  low: { rain: 1800, snow: 2400, leaves: 220 },
  medium: { rain: 3400, snow: 4200, leaves: 440 },
  high: { rain: 5200, snow: 6000, leaves: 720 },
};

/** Company Headquarters stands in the city with its rooms: the only place where the player could see it rain indoors. */
function openRooms(): Vector4 {
  const { center: [x, z], size: [w, d] } = getBuilding("company-hq");
  return new Vector4(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
}

const WHITE = new Color("#ffffff");

/** Rain, snow and autumn leaves around the camera. Mount it only while frames run continuously. */
export function Precipitation({ tier }: { tier: QualityProfile["tier"] }) {
  const groupRef = useRef<Group>(null);
  const falling = useRef<Record<"rain" | "snow" | "leaves", FallingMesh> | null>(null);
  const color = useRef(new Color());

  useLayoutEffect(() => {
    const most = MOST[tier];
    const room = openRooms();
    const meshes = { rain: new FallingMesh("rain", most.rain, room), snow: new FallingMesh("snow", most.snow, room), leaves: new FallingMesh("leaves", most.leaves, room) };
    falling.current = meshes;
    groupRef.current?.add(meshes.rain.mesh, meshes.snow.mesh, meshes.leaves.mesh);
    return () => {
      falling.current = null;
      Object.values(meshes).forEach((mesh) => mesh.dispose());
    };
  }, [tier]);

  useFrame((_, delta) => {
    const meshes = falling.current;
    if (!meshes || useInteriorStore.getState().insideId) return;
    const step = Math.min(delta, 0.1);
    const { rain, snowfall, windX, windZ } = climate;
    const rig = currentLighting();
    // Drops and flakes take their light from the sky behind them.
    const tint = color.current.set(rig.fog.color).lerp(WHITE, 0.45 - 0.3 * rig.stars);
    meshes.rain.update(rain, windX * 0.7, -9.5 - 2.5 * rain, windZ * 0.7, tint, step);
    meshes.snow.update(snowfall, windX * 0.5, -1.25 - 0.5 * snowfall, windZ * 0.5, tint, step);
    const autumn = shareOf(useCalendar.getState(), "autumn");
    // Rain keeps leaves on the ground; wind shakes more of them off.
    const loose = autumn * (1 - 0.7 * rain) * Math.min(1, 0.45 + Math.hypot(windX, windZ) / 12);
    meshes.leaves.update(loose, windX * 0.45 + 0.12, -0.75, windZ * 0.45 + 0.08, tint, step);
  });

  return <group ref={groupRef} name="precipitation" />;
}

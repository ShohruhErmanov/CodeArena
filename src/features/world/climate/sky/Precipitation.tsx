import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef, useState } from "react";
import { Color, Vector4, type Group } from "three";
import { useInteriorStore as useCompanyInteriorStore } from "@/features/company-interiors/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { currentLighting } from "@/three/lighting/lightingConfig";
import { dealershipSites } from "../../openworld/dealerships/site";
import type { QualityProfile } from "../../config/quality";
import { useCalendar } from "../calendarStore";
import { climate, shareOf } from "../climateState";
import { FallingMesh } from "./fallingMesh";
import { coverRooms } from "./openRooms";

/** The most particles of each kind. */
const MOST: Record<QualityProfile["tier"], { rain: number; snow: number; leaves: number }> = {
  low: { rain: 1800, snow: 2400, leaves: 220 },
  medium: { rain: 3400, snow: 4200, leaves: 440 },
  high: { rain: 5200, snow: 6000, leaves: 720 },
};

/** The showrooms of the dealerships, which always stand open: minX, maxX, minZ, maxZ. */
function showrooms(): Vector4[] {
  return dealershipSites().map(({ building: b }) => new Vector4(b.x - b.width / 2, b.x + b.width / 2, b.z - b.depth / 2, b.z + b.depth / 2));
}
const awayFrom = (room: Vector4, x: number, z: number) => Math.hypot((room.x + room.y) / 2 - x, (room.z + room.w) / 2 - z);

const WHITE = new Color("#ffffff");

/** Rain, snow and autumn leaves around the camera. Mount it only while frames run continuously. */
export function Precipitation({ tier }: { tier: QualityProfile["tier"] }) {
  const groupRef = useRef<Group>(null);
  const falling = useRef<Record<"rain" | "snow" | "leaves", FallingMesh> | null>(null);
  const color = useRef(new Color());
  const [showroomBoxes] = useState(showrooms);
  /** The particles keep out of one building: the one whose rooms are open, otherwise the nearest showroom. */
  const room = useRef(new Vector4(1, -1, 1, -1));

  useLayoutEffect(() => {
    const most = MOST[tier];
    // One box shared by the three: written once per frame below.
    const box = room.current;
    const meshes = { rain: new FallingMesh("rain", most.rain, box), snow: new FallingMesh("snow", most.snow, box), leaves: new FallingMesh("leaves", most.leaves, box) };
    falling.current = meshes;
    groupRef.current?.add(meshes.rain.mesh, meshes.snow.mesh, meshes.leaves.mesh);
    return () => {
      falling.current = null;
      Object.values(meshes).forEach((mesh) => mesh.dispose());
    };
  }, [tier]);

  useFrame(({ camera }, delta) => {
    const meshes = falling.current;
    if (!meshes || useInteriorStore.getState().insideId) return;
    const { companyId } = useCompanyInteriorStore.getState();
    const { x, z } = camera.position;
    if (companyId) coverRooms(room.current, companyId);
    else room.current.copy(showroomBoxes.reduce((a, b) => (awayFrom(b, x, z) < awayFrom(a, x, z) ? b : a)));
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

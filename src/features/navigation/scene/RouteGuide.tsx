import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { CanvasTexture, DoubleSide, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDisposables } from "@/three/utils/useDisposables";
import { live } from "../live";
import { EDUCATION_COLOR, ROUTE_COLOR, useNavigationStore } from "../store";
import { beaconGeometry, ribbonOf, showAhead } from "./ribbon";

/** Arrows that point along the way, on a faint strip. */
function arrows(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgb(255 255 255 / 0.35)";
  ctx.fillRect(14, 0, 100, 128);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  // The top of the picture is ahead.
  ctx.moveTo(64, 26);
  ctx.lineTo(108, 74);
  ctx.lineTo(108, 102);
  ctx.lineTo(64, 56);
  ctx.lineTo(20, 102);
  ctx.lineTo(20, 74);
  ctx.closePath();
  ctx.fill();
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const beam = (color: string) => new MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false });

/** The route on the ground ahead of the player, and a light over the destination. Nothing collides with them. */
export function RouteGuide({ world }: { world: CollisionWorld }) {
  const route = useNavigationStore((s) => s.route);
  const waypoint = useNavigationStore((s) => s.waypoint);
  const parts = useDisposables(() => {
    const texture = arrows();
    return {
      texture,
      line: new MeshBasicMaterial({ color: ROUTE_COLOR, map: texture, transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
      light: beam(ROUTE_COLOR),
      education: beam(EDUCATION_COLOR),
      beacon: beaconGeometry(),
    };
  });
  const ribbon = useMemo(() => route && ribbonOf(route, (x, z) => visualGroundHeight(world, x, z)), [route, world]);
  useEffect(() => () => ribbon?.dispose(), [ribbon]);
  useFrame(() => {
    if (ribbon && route) showAhead(ribbon, route, live.along);
  });
  const foot = waypoint && visualGroundHeight(world, waypoint.x, waypoint.z);
  return (
    <group name="route-guide">
      {ribbon && <mesh geometry={ribbon} material={parts.line} frustumCulled={false} renderOrder={2} />}
      {waypoint && <mesh geometry={parts.beacon} material={waypoint.place.kind === "education" ? parts.education : parts.light} position={[waypoint.x, foot ?? 0, waypoint.z]} renderOrder={3} />}
    </group>
  );
}

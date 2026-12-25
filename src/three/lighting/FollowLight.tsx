import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { Color, type Object3D, type PointLight } from "three";
import { palette } from "../materials/palette";

/** The light of a hall the player is in or in front of: under its ceiling, far enough for all of it. */
export interface HallLight {
  x: number;
  y: number;
  z: number;
  intensity: number;
}

interface FollowLightProps {
  targetRef: RefObject<Object3D | null>;
  /** A lit hall near a point, if there is one. The one light moves there: a light more would compile every material again. */
  hallAt?: (x: number, z: number) => HallLight | null;
}

const STREET = { intensity: 2, distance: 9, color: new Color(palette.moonlight) };
const HALL = { distance: 36, color: new Color("#fff1dc") };

function shine(light: PointLight, target: Object3D, hall: HallLight | null, delta: number): void {
  const { x, y, z } = target.position;
  const inHall = light.distance === HALL.distance;
  // Out of the one place, then into the other: nobody sees a lamp fly.
  if ((hall !== null) !== inHall) {
    light.intensity -= delta * 40;
    if (light.intensity > 0) return;
    light.intensity = 0;
    light.distance = hall ? HALL.distance : STREET.distance;
    light.color.copy(hall ? HALL.color : STREET.color);
  }
  if (hall) light.position.set(hall.x, hall.y, hall.z);
  else light.position.set(x, y + 3.2, z);
  light.intensity += ((hall?.intensity ?? STREET.intensity) - light.intensity) * (1 - Math.exp(-delta * 6));
}

/**
 * A soft, short-range light that travels with the player (above and behind the
 * camera side) so the avatar reads clearly in shaded streets at dusk.
 * Linear falloff: with the physical one, a branch right above the player would flare up.
 * No shadows; its 9 m range keeps the per-pixel cost local.
 */
export function FollowLight({ targetRef, hallAt }: FollowLightProps) {
  const light = useRef<PointLight>(null);
  useFrame((_, delta) => {
    const target = targetRef.current;
    if (!target || !light.current) return;
    shine(light.current, target, hallAt?.(target.position.x, target.position.z) ?? null, Math.min(delta, 0.1));
  });
  return <pointLight ref={light} color={STREET.color} intensity={STREET.intensity} distance={STREET.distance} decay={1} />;
}

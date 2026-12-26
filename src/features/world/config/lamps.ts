import { BACKEND_PROPS } from "./backendDistrict";
import { CITY_PROPS } from "./worldLayout";

/** A lit street lamp: where its foot stands and where its bulb is. */
export interface Lamp {
  x: number;
  z: number;
  /** Height of the ground at its foot. */
  ground: number;
  /** Bulb above the ground, metres. */
  height: number;
  /** Width of the soft light seen around the bulb, metres. */
  glow: number;
}

/** Bulb of each lamp model at scale 1, measured in the files: height, and how far it reaches forward. */
const BULBS: Record<string, { y: number; z: number; glow: number }> = {
  // street-props.glb
  Street_Light: { y: 5.59, z: 1.2, glow: 3.6 },
  Plaza_Lamp: { y: 2.66, z: 0, glow: 2.6 },
  // backend-district.glb, already in metres of its placement
  "streetlight-double": { y: 5.7, z: 0, glow: 3.6 },
  // open-world-decor.glb
  "lamp-post": { y: 3.05, z: 0, glow: 2.6 },
  "street-light": { y: 5.8, z: 0.85, glow: 3.8 },
};

interface Standing {
  piece: string;
  x: number;
  y?: number;
  z: number;
  yaw?: number;
  scale?: number;
}

/** The lamps among any placed things. */
export function lampsAmong(things: readonly Standing[]): Lamp[] {
  return things.flatMap(({ piece, x, y = 0, z, yaw = 0, scale = 1 }) => {
    const bulb = BULBS[piece];
    if (!bulb) return [];
    return [{ x: x + Math.sin(yaw) * bulb.z * scale, z: z + Math.cos(yaw) * bulb.z * scale, ground: y, height: bulb.y * scale, glow: bulb.glow }];
  });
}

/** Lamps of the old city: its streets, plaza and the Backend District. */
export const cityLamps = (): Lamp[] => lampsAmong([...CITY_PROPS, ...BACKEND_PROPS]);

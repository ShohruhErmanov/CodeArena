import type { CityBlock } from "../../components/cityLayout";
import type { PropPlacement } from "../../config/streetProps";
import { STREET_HEIGHTS, surfaceAt } from "../../config/streets";
import type { LightString, SeasonalContext, Spot } from "./layout";

/** Strings hang above the ground floor: over every door and every head. */
export const STRING_HEIGHT = 3.75;
/** The bulbs of the model fit a string of this length, metres. */
const STRING_LENGTH = 4.2;
const FLAKE_HEIGHT = 3.35;

const lampTop = (p: PropPlacement) => p.y + 3.1;

/** Garlands across the ways onto the plaza, from lamp to lamp; not where they would hang in front of an arriving player. */
function plazaGates(lamps: readonly PropPlacement[], arrivals: SeasonalContext["arrivals"]): LightString[] {
  const strings: LightString[] = [];
  lamps.forEach((a, i) => {
    for (const b of lamps.slice(i + 1)) {
      const length = Math.hypot(a.x - b.x, a.z - b.z);
      if (length < 5 || length > 11 || Math.hypot(a.x, a.z) > 24 || Math.hypot(b.x, b.z) > 24) continue;
      if (arrivals.some(([x, z]) => Math.hypot((a.x + b.x) / 2 - x, (a.z + b.z) / 2 - z) < 8)) continue;
      strings.push(...stringsBetween([a.x, a.z], [b.x, b.z], lampTop(a)));
    }
  });
  return strings;
}

export function stringsBetween([ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], y: number): LightString[] {
  const total = Math.hypot(bx - ax, bz - az);
  const count = Math.max(1, Math.round(total / STRING_LENGTH));
  const length = total / count;
  return Array.from({ length: count }, (_, k) => {
    const at = (k + 0.5) / count;
    return { x: ax + (bx - ax) * at, y, z: az + (bz - az) * at, yaw: Math.atan2(-(bz - az), bx - ax), scale: STRING_LENGTH, length, chance: at };
  });
}

/** Garlands along the walls that face a pavement. */
export function facadeStrings(blocks: readonly CityBlock[]): LightString[] {
  return blocks.flatMap((b) => {
    const [w, d] = [b.width / 2, b.depth / 2];
    const out = 0.32;
    const sides = [
      { from: [b.x - w, b.z + d + out], to: [b.x + w, b.z + d + out], look: [b.x, b.z + d + 5] },
      { from: [b.x + w, b.z - d - out], to: [b.x - w, b.z - d - out], look: [b.x, b.z - d - 5] },
      { from: [b.x + w + out, b.z + d], to: [b.x + w + out, b.z - d], look: [b.x + w + 5, b.z] },
      { from: [b.x - w - out, b.z - d], to: [b.x - w - out, b.z + d], look: [b.x - w - 5, b.z] },
    ] as const;
    return sides.filter(({ look }) => surfaceAt(look[0], look[1]) !== null).flatMap(({ from, to }) => stringsBetween(from, to, STRING_HEIGHT));
  });
}

export function festiveStrings(props: readonly PropPlacement[], blocks: readonly CityBlock[], arrivals: SeasonalContext["arrivals"]): LightString[] {
  return [...plazaGates(props.filter((p) => p.piece === "Plaza_Lamp"), arrivals), ...facadeStrings(blocks)];
}

/** A snowflake on every street light, on the side of the road, above the heads. */
export function festiveFlakes(props: readonly PropPlacement[]): Spot[] {
  return props
    .filter((p) => p.piece === "Street_Light")
    .map((p, i) => ({ x: p.x, y: Math.max(p.y, STREET_HEIGHTS.walk) + FLAKE_HEIGHT, z: p.z, yaw: p.yaw + Math.PI / 2, scale: 0.95, chance: (i * 0.618) % 1 }));
}

import { createRandom, randomBetween } from "@/three/utils/random";

/** Nodes of seasons.glb (scripts/assets/build-seasons.mjs). */
export type SeasonPiece =
  | "birch" | "birch-gold" | "birch-amber" | "birch-bare" | "birch-snow" | "cherry" | "bush-snow"
  | "flower-red" | "flower-yellow" | "flower-violet"
  | "christmas-tree" | "holiday-lights" | "present" | "snowman" | "snowflake";

export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  /** 0 to 1, evenly spread: decides when in the turn of a season this spot changes, and which variety stands here. */
  chance: number;
}

export interface LightString extends Spot {
  /** Metres from end to end; `scale` keeps its bulbs the same size however long it is. */
  length: number;
}

export interface SeasonalLayout {
  /** The same trees all year round; the season decides what they look like. */
  trees: readonly Spot[];
  flowers: readonly Spot[];
  bushes: readonly Spot[];
  snowmen: readonly Spot[];
  festiveTrees: readonly Spot[];
  presents: readonly Spot[];
}

export interface SeasonalContext {
  /** Open lawn within `room` metres: no paving, building, furniture, door or camera view. */
  isLawn: (x: number, z: number, room: number) => boolean;
  /** Pavement within this many metres: planting nobody walks past would be drawn for nothing. */
  isNearPaving: (x: number, z: number, reach: number) => boolean;
  /** Where players arrive; each gets a decorated tree in sight. */
  arrivals: readonly (readonly [number, number])[];
  half: number;
}

/** Trunk radius of a season tree, and the foot of a decorated tree of scale 1, metres. */
export const TRUNK = 0.24;
export const FESTIVE_FOOT = 0.24;
const TREES = 58;
const BEDS = 34;
const SEED = 20261215;

const apart = (spots: readonly { x: number; z: number }[], x: number, z: number, distance: number) =>
  spots.every((s) => Math.hypot(s.x - x, s.z - z) >= distance);

/** The free lawn nearest to a point, walking outwards from `from` metres. */
function nearestLawn({ isLawn }: SeasonalContext, [cx, cz]: readonly [number, number], from: number, room: number, taken: readonly Spot[]): [number, number] | null {
  for (let radius = from; radius < 34; radius += 0.8) {
    for (let k = 0; k < 28; k += 1) {
      const angle = (k / 28) * Math.PI * 2;
      const [x, z] = [cx + Math.sin(angle) * radius, cz + Math.cos(angle) * radius];
      if (isLawn(x, z, room) && apart(taken, x, z, room + 2)) return [x, z];
    }
  }
  return null;
}

/** Plants the seasons on the lawns between the streets. Deterministic, like the rest of the city. */
export function layoutSeasons(context: SeasonalContext): SeasonalLayout {
  const random = createRandom(SEED);
  const spot = (x: number, z: number, scale: number): Spot => ({ x, y: 0, z, yaw: random() * Math.PI * 2, scale, chance: random() });
  const anywhere = () => randomBetween(random, -context.half, context.half);

  const festiveTrees: Spot[] = [];
  const snowmen: Spot[] = [];
  const presents: Spot[] = [];
  context.arrivals.forEach((arrival, i) => {
    const place = nearestLawn(context, arrival, 6, 2.2, festiveTrees);
    if (!place) return;
    const tree = spot(place[0], place[1], i === 0 ? 7.5 : 4.6 + random());
    festiveTrees.push(tree);
    for (let k = 0; k < 3; k += 1) {
      const angle = tree.yaw + k * 2.1;
      const radius = tree.scale * 0.3;
      presents.push(spot(tree.x + Math.sin(angle) * radius, tree.z + Math.cos(angle) * radius, 1));
    }
    const beside = nearestLawn(context, place, 3.4, 0.9, [...festiveTrees, ...snowmen]);
    if (beside) snowmen.push(spot(beside[0], beside[1], randomBetween(random, 0.85, 1.05)));
  });

  const trees: Spot[] = [];
  for (let tries = 0; trees.length < TREES && tries < 9000; tries += 1) {
    const [x, z] = [anywhere(), anywhere()];
    if (!context.isNearPaving(x, z, 14) || !context.isLawn(x, z, 1.9)) continue;
    if (apart(trees, x, z, 7) && apart(festiveTrees, x, z, 6) && apart(snowmen, x, z, 3)) trees.push(spot(x, z, randomBetween(random, 0.85, 1.2)));
  }

  const flowers: Spot[] = [];
  const bushes: Spot[] = [];
  for (let beds = 0, tries = 0; beds < BEDS && tries < 6000; tries += 1) {
    const [x, z] = [anywhere(), anywhere()];
    if (!context.isNearPaving(x, z, 5) || !context.isLawn(x, z, 1.1) || !apart([...trees, ...festiveTrees, ...snowmen], x, z, 2)) continue;
    beds += 1;
    for (let k = 0; k < 7; k += 1) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 0.95;
      flowers.push(spot(x + Math.sin(angle) * radius, z + Math.cos(angle) * radius, randomBetween(random, 0.75, 1.15)));
    }
    if (beds % 2 === 0) bushes.push(spot(x, z, randomBetween(random, 0.7, 1)));
  }
  return { trees, flowers, bushes, snowmen, festiveTrees, presents };
}

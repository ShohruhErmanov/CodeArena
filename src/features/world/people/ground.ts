import type { WalkMap } from "./walkMap";

/** What people have to know about the ground they walk on. The old city and the open world each answer in their own way. */
export interface Ground {
  /** Good for a step aside: anything free but the road. */
  isPassable: (x: number, z: number) => boolean;
  isRoad: (x: number, z: number) => boolean;
  /** Pavement or path, where people belong. */
  isPavement: (x: number, z: number) => boolean;
  /** Pushes a body out of buildings, trees and street furniture. */
  keepOut: (x: number, z: number) => { x: number; z: number; collided: boolean };
}

export function groundOf(map: WalkMap): Ground {
  return {
    isPassable: (x, z) => map.isPassable(x, z),
    isRoad: (x, z) => map.isRoad(x, z),
    isPavement: (x, z) => map.isWalkable(x, z),
    keepOut: (x, z) => map.keepOutOfSolids(x, z),
  };
}

/** Anything with a point the player can stand at. */
interface Interactable {
  id: string;
  point: readonly [number, number];
  radius: number;
}

/**
 * Nearest location whose interaction radius contains (x, z), or null.
 * `stickyId` gets extra radius (hysteresis) so the prompt does not flicker when
 * the player stands right on the edge.
 */
export function findNearestInteractable<T extends Interactable>(
  locations: readonly T[],
  x: number,
  z: number,
  stickyId: string | null = null,
  hysteresis = 0.75,
): T | null {
  let best: T | null = null;
  let bestDistance = Infinity;
  for (const location of locations) {
    const radius = location.radius + (location.id === stickyId ? hysteresis : 0);
    const distance = Math.hypot(x - location.point[0], z - location.point[1]);
    if (distance <= radius && distance < bestDistance) {
      best = location;
      bestDistance = distance;
    }
  }
  return best;
}

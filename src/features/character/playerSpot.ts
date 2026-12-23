export interface PlayerSpot {
  x: number;
  z: number;
  /** Heading, radians, 0 = +Z. */
  yaw: number;
}

let source: Readonly<PlayerSpot> | null = null;

/** The player runtime registers its body here, so the 2D map can read the position without loading three.js. */
export function setPlayerSource(body: Readonly<PlayerSpot>): void {
  source = body;
}

/** Where the player stands now; null while no 3D city has been shown yet. */
export const playerSpot = (): PlayerSpot | null => (source ? { x: source.x, z: source.z, yaw: source.yaw } : null);

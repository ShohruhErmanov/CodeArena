import type { Placement, Screen } from "../types";

/** Moves (dx, dz) of a group that is turned `rot` degrees and stands at (x, z) into the room. */
export function at(x: number, z: number, rot: number, dx: number, dz: number): { x: number; z: number } {
  const a = (rot * Math.PI) / 180;
  return { x: x + dx * Math.cos(a) + dz * Math.sin(a), z: z - dx * Math.sin(a) + dz * Math.cos(a) };
}

export interface Station {
  furniture: Placement[];
  screens: Screen[];
}

/** From the middle of the desk, before `rot`: the chair (drawn up when somebody sits there) and the keyboard. */
export const chairOf = (taken: boolean) => ({ x: 0.05, z: taken ? 0.8 : 0.92 });
export const keyboardOf = (laptop: boolean) => ({ x: laptop ? -0.2 : 0, z: 0.16 });

interface StationOptions {
  desk: string;
  chair: string;
  deskHeight: number;
  /** Tiles for the monitors, one or two. */
  tiles: readonly string[];
  /** A laptop beside the monitor. */
  laptop?: boolean;
  cup?: boolean;
  /** The chair pushed back and turned a little, degrees. */
  chairTurn?: number;
  /** Which way the chair model faces at rot 0, degrees. */
  chairFront?: number;
  /** A colleague works here (people/crew.ts): the chair is drawn up and turned to the keyboard. */
  taken?: boolean;
}

/** Glass of the monitor model: its middle above the desk and in front of the stand, and its size. */
export const MONITOR_GLASS = { y: 0.292, z: 0.012, width: 0.74, height: 0.4 } as const;

/** A desk with its chair and equipment. The person sits on the +Z side of the desk (before `rot`). */
export function station(x: number, z: number, rot: number, options: StationOptions): Station {
  const { desk, chair, deskHeight: y, tiles, laptop, cup, chairTurn = 0, chairFront = 0, taken = false } = options;
  const furniture: Placement[] = [{ piece: desk, x, z, rot }];
  const screens: Screen[] = [];
  const put = (piece: string, dx: number, dz: number, turn = 0) => furniture.push({ piece, ...at(x, z, rot, dx, dz), y, rot: rot + turn });
  const [seat, keys] = [chairOf(taken), keyboardOf(!!laptop)];
  const toKeys = (Math.atan2(keys.x - seat.x, keys.z - seat.z) * 180) / Math.PI;
  furniture.push({ piece: chair, ...at(x, z, rot, seat.x, seat.z), rot: rot + (taken ? toKeys : 180 + chairTurn) - chairFront });
  const monitors = tiles.length === 2 ? [{ dx: -0.4, turn: 12 }, { dx: 0.4, turn: -12 }] : [{ dx: laptop ? -0.2 : 0, turn: 0 }];
  monitors.forEach(({ dx, turn }, i) => {
    put("monitor", dx, -0.2, turn);
    const stand = at(x, z, rot, dx, -0.2);
    screens.push({ tile: tiles[i]!, ...at(stand.x, stand.z, rot + turn, 0, MONITOR_GLASS.z), y: y + MONITOR_GLASS.y, rot: rot + turn, width: MONITOR_GLASS.width, height: MONITOR_GLASS.height, lit: true, computer: true });
  });
  put("keyboard", keys.x, keys.z);
  put("mouse", laptop ? 0.12 : 0.34, 0.17);
  if (laptop) put("laptop", 0.52, 0.02, -18);
  if (cup) put("cup", -0.62, 0.1, 40);
  return { furniture, screens };
}

export function combine(stations: readonly Station[]): Station {
  return { furniture: stations.flatMap((s) => s.furniture), screens: stations.flatMap((s) => s.screens) };
}

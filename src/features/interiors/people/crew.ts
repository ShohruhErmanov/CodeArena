import type { Look } from "@/features/world/people/look";
import { KEYBOARD_REACH, type SeatHeights } from "@/features/world/people/seated";
import { at, chairOf, keyboardOf } from "../plans/layout";
import { isHome } from "../plans";
import type { HomeId, InteriorId } from "../types";

/** What a model of the city's people wears here. */
type Outfit = Omit<Look, "rig" | "scale">;

interface Member {
  outfit: Outfit;
  /** Left out where the graphics have to be light. */
  extra?: boolean;
}

/** Everything in room coordinates, metres; headings in radians, 0 = +Z. */
export interface Seated extends Member {
  x: number;
  z: number;
  heading: number;
  work: "computer" | "meeting";
}

export interface Standing extends Member {
  x: number;
  z: number;
  faceX: number;
  faceZ: number;
  /** People of one group talk to each other in turn. */
  group: string;
}

export interface Stop {
  x: number;
  z: number;
  faceX: number;
  faceZ: number;
}

export interface Walking extends Member {
  /** Visited one after the other, for ever. */
  stops: readonly Stop[];
}

export interface Crew {
  heights: SeatHeights;
  seated: readonly Seated[];
  standing: readonly Standing[];
  walking: readonly Walking[];
}

/** At the keyboard of a `station` of the plan that is marked as taken. */
function atDesk(x: number, z: number, rot: number, laptop: boolean): Pick<Seated, "x" | "z" | "heading" | "work"> {
  const chair = at(x, z, rot, chairOf(true).x, chairOf(true).z);
  const keyboard = at(x, z, rot, keyboardOf(laptop).x, keyboardOf(laptop).z);
  return atKeyboard(chair.x, chair.z, keyboard.x, keyboard.z);
}

/** Between a chair and a keyboard, close enough for the hands to reach the keys. */
function atKeyboard(chairX: number, chairZ: number, keyX: number, keyZ: number): Pick<Seated, "x" | "z" | "heading" | "work"> {
  const distance = Math.hypot(keyX - chairX, keyZ - chairZ);
  const [dx, dz] = [(keyX - chairX) / distance, (keyZ - chairZ) / distance];
  return { x: keyX - dx * KEYBOARD_REACH, z: keyZ - dz * KEYBOARD_REACH, heading: Math.atan2(dx, dz), work: "computer" };
}

/** A little forward on a chair at a meeting table, `side` = the direction of the table along z. */
const atTable = (x: number, z: number, side: 1 | -1): Pick<Seated, "x" | "z" | "heading" | "work"> => ({ x, z: z + side * 0.07, heading: side === 1 ? 0 : Math.PI, work: "meeting" });

const NODE_CREW: Crew = {
  heights: { seat: 0.48, desk: 0.79, table: 0.75 },
  seated: [
    { ...atDesk(-6.35, 4.08, 0, false), outfit: { model: "Man_Hoodie", skin: "#d39f75", hair: "#33221a", top: "#3f7a4f", bottom: "#1f242d" } },
    { ...atDesk(-6.35, 3.12, 180, true), outfit: { model: "Woman_Casual", skin: "#e6b892", hair: "#553523", top: "#d9ded9", bottom: "#2f3b4f" } },
    { ...atDesk(-4.3, -0.92, 0, false), outfit: { model: "Man_Casual", skin: "#96623d", hair: "#1c1512", top: "#7d8a83", bottom: "#1f242d" } },
    { ...atDesk(-6.35, -1.88, 180, true), outfit: { model: "Man_Casual", skin: "#e6b892", hair: "#8a5a33", top: "#2f5a3f", bottom: "#3f4d45" } },
    { ...atTable(4.85, 1, -1), outfit: { model: "Woman_Suit", skin: "#bd8458", hair: "#1c1512", top: "#26352f", bottom: "#26352f" } },
    { ...atTable(5.9, -1, 1), outfit: { model: "Man_Business", skin: "#d39f75", hair: "#6d6a68", top: "#3b3c40", bottom: "#1f242d" }, extra: true },
  ],
  standing: [
    // At the diagram of the event loop.
    { x: -2.85, z: -6.45, faceX: -2.2, faceZ: -7.4, group: "board", outfit: { model: "Man_Hoodie", skin: "#6f4529", hair: "#1c1512", top: "#5d6b64", bottom: "#2f3b4f" } },
    { x: -1.6, z: -6.4, faceX: -2.2, faceZ: -7.4, group: "board", outfit: { model: "Woman_Casual", skin: "#d39f75", hair: "#7b2f1f", top: "#4f8a5c", bottom: "#1f242d" } },
    // Presents the architecture on the wall screen to the table.
    { x: 8.2, z: 0.55, faceX: 5.4, faceZ: 0, group: "review", outfit: { model: "Man_Business", skin: "#bd8458", hair: "#33221a", top: "#26352f", bottom: "#1f242d" } },
  ],
  walking: [
    {
      outfit: { model: "Man_Casual", skin: "#4c2f1e", hair: "#1c1512", top: "#9fb0a6", bottom: "#2f3b4f" },
      stops: [
        { x: 7.55, z: 2.7, faceX: 8.5, faceZ: 2.7 },
        { x: -2.6, z: 1.6, faceX: -4.3, faceZ: 3.1 },
        { x: 5.95, z: -3.7, faceX: 6.15, faceZ: -6.9 },
      ],
    },
    {
      outfit: { model: "Woman_Suit", skin: "#e6b892", hair: "#b98f55", top: "#3d4f46", bottom: "#2a2f33" },
      extra: true,
      stops: [
        { x: -6.4, z: -6.3, faceX: -6.4, faceZ: -7.1 },
        { x: 3.6, z: 1.6, faceX: 5.9, faceZ: 0 },
        { x: -7.3, z: 1.1, faceX: -8.35, faceZ: 1.4 },
      ],
    },
  ],
};

const EXPRESS_CREW: Crew = {
  heights: { seat: 0.4, desk: 0.74, table: 0.76 },
  seated: [
    { ...atDesk(-4.2, 0, 0, true), outfit: { model: "Woman_Street", skin: "#e6b892", hair: "#7b2f1f", top: "#c86b98", bottom: "#1f242d" } },
    { ...atDesk(-5, -1.6, 180, true), outfit: { model: "Man_Hoodie", skin: "#96623d", hair: "#1c1512", top: "#6b4a88", bottom: "#1f242d" } },
    { ...atKeyboard(0.95, 1.4, 0.95, 0.74), outfit: { model: "Man_Casual", skin: "#d39f75", hair: "#553523", top: "#d59ab8", bottom: "#2f3b4f" } },
    { ...atKeyboard(4.25, 1.4, 4.25, 0.74), outfit: { model: "Woman_Casual", skin: "#6f4529", hair: "#1c1512", top: "#8f6fb0", bottom: "#1f242d" } },
    { ...atKeyboard(3.15, -0.6, 3.15, 0.06), outfit: { model: "Man_Hoodie", skin: "#e6b892", hair: "#b98f55", top: "#33303a", bottom: "#42577a" }, extra: true },
  ],
  standing: [
    // Around the end of the shared table.
    { x: 5.4, z: -0.15, faceX: 4.4, faceZ: 0.4, group: "table", outfit: { model: "Woman_Dress", skin: "#bd8458", hair: "#33221a", top: "#6b4a78", bottom: "#6b4a78" } },
    { x: 5.55, z: 0.95, faceX: 4.4, faceZ: 0.4, group: "table", outfit: { model: "Man_Casual", skin: "#4c2f1e", hair: "#1c1512", top: "#e8d9e2", bottom: "#33303a" } },
    // In front of the big screen with the REST routes.
    { x: 3.5, z: -7.15, faceX: 1.6, faceZ: -8.4, group: "stage", outfit: { model: "Woman_Street", skin: "#d39f75", hair: "#1c1512", top: "#33303a", bottom: "#4a2f3a" } },
    { x: 0.35, z: -6.9, faceX: 1.6, faceZ: -8.4, group: "stage", outfit: { model: "Man_Hoodie", skin: "#bd8458", hair: "#33221a", top: "#b0678c", bottom: "#1f242d" } },
    { x: 2.45, z: -6.55, faceX: 1.6, faceZ: -8.4, group: "stage", outfit: { model: "Woman_Casual", skin: "#e6b892", hair: "#8a5a33", top: "#a58ac4", bottom: "#2f3b4f" }, extra: true },
  ],
  walking: [
    {
      outfit: { model: "Man_Casual", skin: "#e6b892", hair: "#7b2f1f", top: "#5b3f78", bottom: "#1f242d" },
      stops: [
        { x: 6.2, z: -6.2, faceX: 7.15, faceZ: -6.3 },
        { x: -6.6, z: -4.3, faceX: -7.44, faceZ: -4.3 },
        { x: 1.4, z: 2.6, faceX: 2.6, faceZ: 0.4 },
      ],
    },
    {
      outfit: { model: "Woman_Casual", skin: "#96623d", hair: "#1c1512", top: "#e39abf", bottom: "#33303a" },
      extra: true,
      stops: [
        { x: -6.6, z: -7.6, faceX: -7.46, faceZ: -6.6 },
        { x: -1.9, z: -1.2, faceX: -4.6, faceZ: -0.8 },
        { x: 0.4, z: 5.9, faceX: 1.6, faceZ: 8.4 },
      ],
    },
  ],
};

/** The rooms with a team; the player lives alone at home. */
export type OfficeId = Exclude<InteriorId, HomeId>;
export const hasCrew = (id: InteriorId): id is OfficeId => !isHome(id);

export const CREWS: Readonly<Record<OfficeId, Crew>> = { "nodejs-building": NODE_CREW, "expressjs-building": EXPRESS_CREW };

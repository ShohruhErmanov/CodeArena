import type { OwnedKind, OwnedThing } from "./api";

/** The sections of the page. A kind that is not listed would be missing from it, so every kind has its group. */
const GROUP_OF = {
  HOME: "homes",
  VEHICLE: "cars",
  FURNITURE: "furniture",
  ROOM_ITEM: "furniture",
  ROOM_STYLE: "furniture",
  PRODUCT: "things",
  VEHICLE_PART: "things",
  PROFILE_COSMETIC: "things",
} as const satisfies Record<OwnedKind, string>;
export type Group = (typeof GROUP_OF)[OwnedKind];

export const ofGroup = (things: readonly OwnedThing[], group: Group) => things.filter((x) => GROUP_OF[x.kind] === group);

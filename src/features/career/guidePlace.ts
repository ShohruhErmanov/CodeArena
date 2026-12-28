import type { Interactable } from "@/features/locations/interactions/proximity";

/** The guide on the plaza, two steps to the right of where a new player begins. */
export const GUIDE = { id: "city-guide", x: 2, z: 18.6, heading: -0.45 } as const;
/** Where E speaks to them. */
export const GUIDE_SPOT: Interactable = { id: GUIDE.id, point: [GUIDE.x, GUIDE.z], radius: 2.4 };
/** Nobody walks through them, neither the player nor the pedestrians. */
export const GUIDE_COLLIDER = { kind: "cylinder", id: GUIDE.id, x: GUIDE.x, z: GUIDE.z, radius: 0.32, height: 1.8, seeThrough: true } as const;

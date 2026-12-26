import type { Person } from "./person";

/** The pedestrians in the streets right now, for others who have to notice them (the birds, the drivers). Read-only, never React state. */
export const presentPeople: { list: readonly Pick<Person, "x" | "z" | "vx" | "vz" | "opacity" | "alert">[] } = { list: [] };

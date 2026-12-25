import type { Person } from "./person";

/** The pedestrians in the streets right now, for others who have to notice them (the birds). Read-only, never React state. */
export const presentPeople: { list: readonly Pick<Person, "x" | "z" | "opacity">[] } = { list: [] };

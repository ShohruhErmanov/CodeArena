import type { InteriorLayout, ObjectKind, ObjectSpec, StaffRole, StaffSpec } from "../types";

/** Who stands where they are found, and who has a day of their own. Read by the collision (planInterior) and by the staff. */

const LEADERS: readonly StaffRole[] = ["teamLead", "projectManager", "maintainer", "instructor", "host"];
/** Where somebody goes for a moment. A `staff` place is the side of a colleague's desk. */
const ERRANDS: readonly ObjectKind[] = ["coffee", "roadmap", "bookshelf", "projects", "exhibit", "servers", "view", "staff"];

export interface Office {
  /** Called to by the others for the short meeting. Never leaves the place; null where there is nobody to lead one. */
  host: StaffSpec | null;
  /** Nobody can be sent for who has a place in the interactions: the visitor must find them there. */
  free: StaffSpec[];
  errands: ObjectSpec[];
}

export function officeOf(layout: InteriorLayout, floor: string): Office {
  const here = layout.staff.filter((s) => s.floor === floor);
  const errands = layout.interactions.filter((o) => o.floor === floor && ERRANDS.includes(o.kind));
  const isExpected = (s: StaffSpec) => layout.interactions.some((o) => o.staff === s.id);
  const free = here.filter((s) => !isExpected(s));
  const leaders = LEADERS.flatMap((role) => here.filter((s) => s.role === role && s.pose === "stand"));
  // A free leader stays for the others, if there are any.
  const host = leaders.find((s) => free.some((f) => f !== s)) ?? null;
  return { host, free: free.filter((s) => s !== host), errands };
}

/** Whoever walks about is no solid: the player pushes them gently aside. */
export const wanderersOf = (layout: InteriorLayout): Set<string> => new Set(layout.floors.flatMap((f) => officeOf(layout, f.id).free.map((s) => s.id)));

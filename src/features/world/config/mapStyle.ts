import type { District } from "./districts";

/** Half-extent in metres shown by the city map (the FRONTEND city reaches z = -142). */
export const MAP_EXTENT = 146;

export const accentColor = (district: District) =>
  district.accent === "violet" ? "var(--accent)" : district.accent === "green" ? "var(--success)" : "var(--primary)";

/**
 * Looks an interior can take. An archetype is a style, not a company: names and records come from the building registry
 * (and later the API). The rooms are baked in Blender, so an archetype colours the furniture and sets the light.
 */
export type ArchetypeId = "startup" | "enterprise" | "security" | "research";

export interface Archetype {
  /** Light from the ceiling and light thrown back by the floor, linear RGB. */
  sky: readonly [number, number, number];
  bounce: readonly [number, number, number];
  /** Library materials of the furniture kit replaced by others: this is what changes sofas, desks and cupboards. */
  materials: Readonly<Record<string, string>>;
}

export const ARCHETYPES: Record<ArchetypeId, Archetype> = {
  enterprise: { sky: [1, 0.94, 0.86], bounce: [0.52, 0.47, 0.41], materials: {} },
  startup: {
    sky: [1, 0.93, 0.82],
    bounce: [0.58, 0.48, 0.38],
    materials: { CA_Walnut: "CA_Oak", CA_CanvasTeal: "CA_CanvasWarm", CA_Leather: "CA_Canvas", CA_Fabric: "CA_CanvasTeal" },
  },
  security: {
    sky: [0.78, 0.88, 1],
    bounce: [0.3, 0.34, 0.4],
    materials: { CA_Oak: "CA_Ink", CA_Walnut: "CA_Plastic", CA_CanvasTeal: "CA_Banner", CA_CanvasWarm: "CA_Fabric" },
  },
  research: {
    sky: [0.95, 0.97, 1],
    bounce: [0.56, 0.58, 0.62],
    materials: { CA_Walnut: "CA_Wall", CA_CanvasTeal: "CA_Banner", CA_Leather: "CA_Wall", CA_Plastic: "CA_Paint" },
  },
};

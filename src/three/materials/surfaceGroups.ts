import library from "./library.json";

type MaterialName = keyof typeof library.materials;

/**
 * Materials in one group share their texture maps and render state, so they can be drawn together:
 * the texture set for textured ones, "plain" for everything untextured. Metal counts as plain,
 * its brushed map is not visible on the thin trims it is used for.
 */
export type SurfaceGroup = "concrete" | "asphalt" | "paving" | "wood" | "grass" | "plain" | "foliage" | "blades" | "glass";

const SPECIAL: Partial<Record<MaterialName, SurfaceGroup>> = {
  CA_Metal: "plain",
  CA_Leaves: "foliage",
  CA_LeafTip: "foliage",
  CA_Blades: "blades",
  CA_Glass: "glass",
  CA_OfficeGlass: "glass",
};

export function surfaceGroupOf(name: MaterialName): SurfaceGroup {
  const spec = library.materials[name];
  return SPECIAL[name] ?? ("surface" in spec ? (spec.surface as SurfaceGroup) : "plain");
}

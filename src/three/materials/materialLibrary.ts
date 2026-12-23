import {
  DoubleSide,
  FrontSide,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  type Object3D,
  type Texture,
} from "three";
import library from "./library.json";
import { applyClimate, type ClimateOptions } from "./climateMaterial";
import { patchSurfaceMaterial, valuesOfMaterial, type SurfaceValues } from "./mergedSurface";
import type { SurfaceGroup } from "./surfaceGroups";

export type LibraryMaterialName = keyof typeof library.materials;
export type SurfaceName = keyof typeof library.surfaces;
/** "full": colour, normal and occlusion/roughness maps. "color": colour map only (Low tier). */
export type SurfaceDetail = "full" | "color";

interface MaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
  surface?: SurfaceName;
  normalScale?: number;
  opacity?: number;
  emissive?: number;
  doubleSided?: boolean;
}

interface SurfaceMaps {
  color: Texture | null;
  normal: Texture | null;
  orm: Texture | null;
}

export type SurfaceSet = Record<SurfaceName, SurfaceMaps>;

const SPECS = library.materials as Record<LibraryMaterialName, MaterialSpec>;
export const LIBRARY_MATERIAL_NAMES = Object.keys(SPECS) as LibraryMaterialName[];
export const SURFACE_NAMES = Object.keys(library.surfaces) as SurfaceName[];

export function isLibraryMaterial(name: string): name is LibraryMaterialName {
  return Object.hasOwn(SPECS, name);
}

export function surfaceMapPaths(surface: SurfaceName, detail: SurfaceDetail): string[] {
  const maps = detail === "full" ? ["color", "normal", "orm"] : ["color"];
  return maps.map((map) => `assets/3d/textures/${surface}_${map}.webp`);
}

/**
 * Loads the tiling maps. A map that fails to load becomes null and the material
 * falls back to its flat library colour, so the world never depends on a texture.
 */
export async function loadSurfaces(detail: SurfaceDetail, baseUrl: string): Promise<SurfaceSet> {
  const loader = new TextureLoader();
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const entries = await Promise.all(
    SURFACE_NAMES.map(async (surface) => {
      const load = async (path: string | undefined, isColor: boolean) => {
        if (!path) return null;
        try {
          const texture = await loader.loadAsync(base + path);
          texture.wrapS = texture.wrapT = RepeatWrapping;
          // Library geometry carries UVs in metres.
          texture.repeat.setScalar(1 / library.surfaces[surface].tile);
          texture.anisotropy = 8;
          if (isColor) texture.colorSpace = SRGBColorSpace;
          return texture;
        } catch {
          return null;
        }
      };
      const [color, normal, orm] = surfaceMapPaths(surface, detail);
      const maps = await Promise.all([load(color, true), load(normal, false), load(orm, false)]);
      return [surface, { color: maps[0], normal: maps[1], orm: maps[2] }] as const;
    }),
  );
  return Object.fromEntries(entries) as SurfaceSet;
}

export function createLibraryMaterial(name: LibraryMaterialName, surfaces: SurfaceSet | null): MeshStandardMaterial {
  const spec = SPECS[name];
  const maps = spec.surface && surfaces ? surfaces[spec.surface] : null;
  const opacity = spec.opacity ?? 1;
  const material = new MeshStandardMaterial({
    name,
    color: spec.color,
    roughness: spec.roughness,
    metalness: spec.metalness,
    map: maps?.color ?? null,
    normalMap: maps?.normal ?? null,
    roughnessMap: maps?.orm ?? null,
    aoMap: maps?.orm ?? null,
    side: spec.doubleSided ? DoubleSide : FrontSide,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  });
  if (spec.normalScale !== undefined) material.normalScale = new Vector2(spec.normalScale, spec.normalScale);
  if (spec.emissive) {
    material.emissive.set(spec.color);
    material.emissiveIntensity = spec.emissive;
  }
  return material;
}

const DOUBLE_SIDED: readonly SurfaceGroup[] = ["foliage", "blades"];

/** Everything drawn with these stands in the open; rooms make their own materials from the same maps. Glass sheds the weather. */
const OUTDOORS: Record<SurfaceGroup, ClimateOptions | null> = {
  concrete: {},
  asphalt: { surface: "road" },
  paving: {},
  wood: {},
  grass: { surface: "grass" },
  plain: {},
  foliage: { surface: "leaves", sways: true },
  blades: { surface: "grass", sways: true },
  glass: null,
};

/** White material with a group's maps; the actual values come from the vertices (see mergedSurface.ts). */
function createGroupMaterial(group: SurfaceGroup, surfaces: SurfaceSet | null): MeshStandardMaterial {
  const maps = surfaces && group in surfaces ? surfaces[group as SurfaceName] : null;
  const opacity = group === "glass" ? (SPECS.CA_Glass.opacity ?? 1) : 1;
  const material = new MeshStandardMaterial({
    name: `surface-${group}`,
    roughness: 1,
    metalness: 1,
    map: maps?.color ?? null,
    normalMap: maps?.normal ?? null,
    roughnessMap: maps?.orm ?? null,
    aoMap: maps?.orm ?? null,
    side: DOUBLE_SIDED.includes(group) ? DoubleSide : FrontSide,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity === 1,
  });
  patchSurfaceMaterial(material);
  const outdoors = OUTDOORS[group];
  if (outdoors) applyClimate(material, outdoors);
  return material;
}

/** One shared material per library name: every building that uses CA_Stone shares a shader program and its maps. */
export class MaterialLibrary {
  private readonly materials = new Map<LibraryMaterialName, MeshStandardMaterial>();
  private readonly groups = new Map<SurfaceGroup, MeshStandardMaterial>();

  constructor(private readonly surfaces: SurfaceSet | null) {}

  get(name: LibraryMaterialName): MeshStandardMaterial {
    let material = this.materials.get(name);
    if (!material) {
      material = createLibraryMaterial(name, this.surfaces);
      this.materials.set(name, material);
    }
    return material;
  }

  /** Shared material for geometry that carries its values per vertex. */
  surface(group: SurfaceGroup): MeshStandardMaterial {
    let material = this.groups.get(group);
    if (!material) {
      material = createGroupMaterial(group, this.surfaces);
      this.groups.set(group, material);
    }
    return material;
  }

  valuesOf(name: LibraryMaterialName): SurfaceValues {
    return valuesOfMaterial(this.get(name));
  }

  /** The same material as seen from afar, without its maps: the colour includes their average. */
  untexturedValuesOf(name: LibraryMaterialName): SurfaceValues {
    const values = this.valuesOf(name);
    const { surface } = SPECS[name];
    const spec: { tile: number; mean?: number[] } | undefined = surface && library.surfaces[surface];
    const [r = 1, g = 1, b = 1] = spec?.mean ?? [];
    values.color.setRGB(values.color.r * r, values.color.g * g, values.color.b * b);
    return values;
  }

  /**
   * Replaces library-named GLB materials with the shared ones. Run it on a clone: the cached
   * original keeps its own materials, so releasing an asset never disposes shared ones.
   * Returns the names that are not in the library and were left as exported.
   */
  applyTo(root: Object3D): string[] {
    const unknown = new Set<string>();
    root.traverse((object) => {
      if (!(object instanceof Mesh) || Array.isArray(object.material)) return;
      const { name } = object.material as MeshStandardMaterial;
      if (isLibraryMaterial(name)) object.material = this.get(name);
      else unknown.add(name);
    });
    return [...unknown];
  }

  /** Releases GPU copies. The objects stay usable: three.js uploads them again on next use. */
  dispose(): void {
    for (const material of this.materials.values()) material.dispose();
    for (const material of this.groups.values()) material.dispose();
    if (!this.surfaces) return;
    for (const maps of Object.values(this.surfaces)) {
      maps.color?.dispose();
      maps.normal?.dispose();
      maps.orm?.dispose();
    }
  }
}

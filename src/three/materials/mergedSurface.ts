import {
  BufferAttribute,
  Mesh,
  ShaderChunk,
  Vector2,
  type BufferGeometry,
  type Color,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { isLibraryMaterial, type LibraryMaterialName, type MaterialLibrary } from "./materialLibrary";
import { surfaceGroupOf, type SurfaceGroup } from "./surfaceGroups";

/** What a material contributes once its texture maps are shared: one set of values per vertex. */
export interface SurfaceValues {
  color: Color;
  roughness: number;
  metalness: number;
  /** Emitted light as a multiple of the colour. */
  emissive: number;
  normalScale: number;
}

const VALUES = "surfaceValues";

/**
 * Turns a white standard material into one that reads colour, roughness, metalness, glow and bump
 * strength per vertex. Everything that shares a set of texture maps then fits into one draw call.
 */
export function patchSurfaceMaterial(material: MeshStandardMaterial): void {
  material.vertexColors = true;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 ${VALUES};\nvarying vec4 vSurface;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvSurface = ${VALUES};`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vSurface;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor *= vSurface.x;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = vSurface.y;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vSurface.z;")
      .replace(
        "#include <normal_fragment_maps>",
        ShaderChunk.normal_fragment_maps.replace("mapN.xy *= normalScale;", "mapN.xy *= normalScale * vSurface.w;"),
      );
  };
  material.customProgramCacheKey = () => "merged-surface";
}

export function writeSurfaceValues(geometry: BufferGeometry, values: SurfaceValues): BufferGeometry {
  const { count } = geometry.getAttribute("position");
  const colors = new Float32Array(count * 3);
  const surface = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    values.color.toArray(colors, i * 3);
    surface.set([values.roughness, values.metalness, values.emissive, values.normalScale], i * 4);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setAttribute(VALUES, new BufferAttribute(surface, 4));
  return geometry;
}

/** Values of any opaque standard material, for models that bring their own untextured materials. */
export function valuesOfMaterial(material: MeshStandardMaterial): SurfaceValues {
  const glows = material.emissive.r + material.emissive.g + material.emissive.b > 0;
  return {
    color: material.color.clone(),
    roughness: material.roughness,
    metalness: material.metalness,
    emissive: glows ? material.emissiveIntensity : 0,
    normalScale: (material.normalScale ?? new Vector2(1, 1)).x,
  };
}

/** One primitive as plain floats in world space of its scene; GLBs store it quantised under a node transform. */
export function bakeGeometry(mesh: Mesh): BufferGeometry {
  const source = mesh.geometry;
  const geometry = source.clone();
  for (const name of Object.keys(geometry.attributes)) geometry.deleteAttribute(name);
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) {
    const attribute = source.getAttribute(name);
    if (!attribute && name !== "uv") throw new Error(`${mesh.name}: geometry has no ${name}`);
    const { count } = source.getAttribute("position");
    const values = new Float32Array(count * size);
    for (let i = 0; attribute && i < count; i += 1) {
      values[i * size] = attribute.getX(i);
      values[i * size + 1] = attribute.getY(i);
      if (size === 3) values[i * size + 2] = attribute.getZ(i);
    }
    geometry.setAttribute(name, new BufferAttribute(values, size));
  }
  const index = source.index ? Array.from(source.index.array) : Array.from({ length: source.getAttribute("position").count }, (_, i) => i);
  geometry.setIndex(index);
  return geometry.applyMatrix4(mesh.matrixWorld);
}

export interface MergeOptions {
  castShadow: boolean;
  /** Which parts cast. Parts that do and parts that do not become separate meshes. Default: all. */
  casts?: (material: string, mesh: Mesh) => boolean;
  /** Leaves out the parts under this node. */
  without?: string;
  /** False: materials named like library ones still keep the values the file gives them. */
  useLibrary?: boolean;
  /** Draws leaves with the untextured parts: one call less. */
  plainFoliage?: boolean;
  /** Draws everything with the untextured parts, for models only seen from afar: one mesh. */
  untextured?: boolean;
}

export interface MergedModel {
  meshes: Mesh[];
  dispose: () => void;
}

/**
 * Rebuilds a static model as one mesh per surface group, under the shared library maps.
 * The source scene is only read, so the cached GLB can be released on its own.
 */
export function mergeModel(root: Object3D, library: MaterialLibrary, { castShadow, casts = () => true, without, useLibrary = true, plainFoliage = false, untextured = false }: MergeOptions): MergedModel {
  root.updateMatrixWorld(true);
  const groups = new Map<string, { group: SurfaceGroup; cast: boolean; parts: BufferGeometry[] }>();
  root.traverse((object) => {
    if (!(object instanceof Mesh) || (without && (object.name === without || object.parent?.name === without))) return;
    const material = object.material as MeshStandardMaterial;
    const known = useLibrary && isLibraryMaterial(material.name);
    let group: SurfaceGroup = known ? surfaceGroupOf(material.name as LibraryMaterialName) : "plain";
    if (untextured || (plainFoliage && group === "foliage")) group = "plain";
    const name = material.name as LibraryMaterialName;
    const values = known ? (untextured ? library.untexturedValuesOf(name) : library.valuesOf(name)) : valuesOfMaterial(material);
    const cast = castShadow && casts(material.name, object);
    const key = `${group}${cast ? "-cast" : ""}`;
    const entry = groups.get(key) ?? { group, cast, parts: [] };
    entry.parts.push(writeSurfaceValues(bakeGeometry(object), values));
    groups.set(key, entry);
  });
  const meshes = [...groups].map(([key, { group, cast, parts }]) => {
    const geometry = mergeGeometries(parts);
    if (!geometry) throw new Error(`${root.name}: could not merge ${key}`);
    for (const part of parts) part.dispose();
    const mesh = new Mesh<BufferGeometry, Material>(geometry, library.surface(group));
    mesh.name = `merged-${key}`;
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    return mesh;
  });
  return {
    meshes,
    dispose() {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
    },
  };
}

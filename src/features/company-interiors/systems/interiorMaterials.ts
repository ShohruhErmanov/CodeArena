import { Color, DoubleSide, MeshStandardMaterial, ShaderChunk, type Texture, type WebGLProgramParametersWithUniforms } from "three";
import { patchSurfaceMaterial } from "@/three/materials/mergedSurface";
import type { MaterialLibrary } from "@/three/materials/materialLibrary";
import type { SurfaceGroup } from "@/three/materials/surfaceGroups";
import type { Archetype } from "../data/archetypes";

/** Reflections of the open sky are much brighter than those of a room. */
const REFLECTION = 0.3;

const NO_SUN = ShaderChunk.lights_fragment_begin.replaceAll("defined( RE_Direct )", "defined( INDOOR_HAS_NO_DIRECT_LIGHT )");
const NO_SKY = ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", "");

/**
 * The sun and the sky of the city must not light a room through its walls. Rooms get their light from the baked map;
 * what stands or moves in them from a soft ceiling light, darkened by the occlusion in the vertices.
 */
function lightIndoors(material: MeshStandardMaterial, baked: boolean, ambient: { sky: Color; bounce: Color }): void {
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer) => {
    compile.call(material, shader, renderer);
    if (!baked) {
      shader.uniforms.uCeiling = { value: ambient.sky };
      shader.uniforms.uBounce = { value: ambient.bounce };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float occlusion;\nvarying float vOcclusion;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvOcclusion = occlusion;");
    }
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>${baked ? "" : "\nuniform vec3 uCeiling;\nuniform vec3 uBounce;\nvarying float vOcclusion;"}`)
      .replace("#include <lights_fragment_begin>", NO_SUN)
      .replace(
        "#include <lights_fragment_maps>",
        `${NO_SKY}
        #if defined( RE_IndirectDiffuse )
          ${baked ? "" : "irradiance += mix( uBounce, uCeiling, inverseTransformDirection( geometryNormal, viewMatrix ).y * 0.5 + 0.5 ) * vOcclusion;"}
        #endif
        #if defined( RE_IndirectSpecular )
          radiance *= ${REFLECTION.toFixed(2)}${baked ? "" : " * vOcclusion"};
        #endif`,
      );
  };
  material.customProgramCacheKey = () => `interior-${baked ? "baked" : "lit"}`;
}

export interface Lightmap {
  texture: Texture;
  /** Brightness of a white pixel (company_interior.py reports it). */
  scale: number;
}

/** Materials of one interior. The texture maps belong to the shared library; only the materials are disposed here. */
export class InteriorMaterials {
  private readonly made = new Map<string, MeshStandardMaterial>();
  private readonly ambient: { sky: Color; bounce: Color };

  constructor(private readonly library: MaterialLibrary, private readonly lightmap: Lightmap, archetype: Archetype, brightness: number) {
    this.ambient = { sky: new Color(...archetype.sky).multiplyScalar(brightness), bounce: new Color(...archetype.bounce).multiplyScalar(brightness) };
  }

  /** Batches have a material of their own: one that both kinds of mesh share would change its shader twice in every frame. */
  get(group: SurfaceGroup, kind: "baked" | "single" | "batch"): MeshStandardMaterial {
    const key = `${group}-${kind}`;
    const baked = kind === "baked";
    let material = this.made.get(key);
    if (material) return material;
    const shared = this.library.surface(group);
    material = new MeshStandardMaterial({
      name: `interior-${key}`,
      roughness: 1,
      metalness: 1,
      map: shared.map,
      normalMap: shared.normalMap,
      roughnessMap: shared.roughnessMap,
      side: group === "glass" || group === "foliage" ? DoubleSide : shared.side,
    });
    if (group === "glass") {
      material.transparent = true;
      material.opacity = 0.14;
      material.depthWrite = false;
    }
    if (baked) {
      material.lightMap = this.lightmap.texture;
      material.lightMapIntensity = Math.PI * this.lightmap.scale;
    }
    patchSurfaceMaterial(material);
    lightIndoors(material, baked, this.ambient);
    this.made.set(key, material);
    return material;
  }

  dispose(): void {
    for (const material of this.made.values()) material.dispose();
  }
}

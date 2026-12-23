import type { MeshStandardMaterial } from "three";
import { applyClimate } from "@/three/materials/climateMaterial";

/**
 * Breaks up the single green of the ground: broad drier and deeper patches, plus a finer mottling
 * that fades with distance. Works in world metres, so the pattern does not repeat with the texture.
 */
export function addMeadowVariation(material: MeshStandardMaterial): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vMeadow;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMeadow = ( modelMatrix * vec4( position, 1.0 ) ).xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vMeadow;
        float meadowHash( vec2 p ) {
          vec3 q = fract( vec3( p.xyx ) * 0.1031 );
          q += dot( q, q.yzx + 33.33 );
          return fract( ( q.x + q.y ) * q.z );
        }
        float meadowNoise( vec2 p ) {
          vec2 i = floor( p );
          vec2 f = fract( p );
          f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( meadowHash( i ), meadowHash( i + vec2( 1.0, 0.0 ) ), f.x ),
            mix( meadowHash( i + vec2( 0.0, 1.0 ) ), meadowHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
        }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float broad = meadowNoise( vMeadow / 27.0 ) * 0.6 + meadowNoise( vMeadow / 11.0 + 7.3 ) * 0.4;
        float fine = meadowNoise( vMeadow / 2.3 ) - 0.5;
        vec3 deep = vec3( 0.62, 0.80, 0.66 );
        vec3 dry = vec3( 1.26, 1.12, 0.82 );
        diffuseColor.rgb *= mix( deep, dry, smoothstep( 0.24, 0.76, broad ) );
        diffuseColor.rgb *= 1.0 + fine * 0.26 * ( 1.0 - smoothstep( 30.0, 110.0, length( vViewPosition ) ) );`,
      );
  };
  material.customProgramCacheKey = () => "meadow";
  return applyClimate(material, { surface: "grass" });
}

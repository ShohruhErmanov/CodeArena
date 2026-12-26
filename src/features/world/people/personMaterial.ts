import { addLamplight } from "@/three/materials/climateMaterial";
import { MeshDepthMaterial, MeshStandardMaterial, type DataTexture, type Material } from "three";

/**
 * Texels per person in the state texture: pose (row A, row B, share of B, opacity), then the colours by slot: skin, hair,
 * top, bottom, hat, arms, legs. The hat's alpha says whether there is one.
 */
export const STATE_TEXELS = 8;
const HAT = 5;

const DECLARATIONS = /* glsl */ `
#include <batching_pars_vertex>
attribute vec4 joints;
attribute vec4 tone;
uniform highp sampler2D uPoses;
uniform highp sampler2D uPeople;
vec3 poseAt( float joint, float row, vec3 point ) {
  vec2 size = vec2( textureSize( uPoses, 0 ) );
  float x = joint * 3.0 + 0.5;
  float v = ( row + 0.5 ) / size.y;
  vec4 p = vec4( point, 1.0 );
  return vec3(
    dot( textureLod( uPoses, vec2( x / size.x, v ), 0.0 ), p ),
    dot( textureLod( uPoses, vec2( ( x + 1.0 ) / size.x, v ), 0.0 ), p ),
    dot( textureLod( uPoses, vec2( ( x + 2.0 ) / size.x, v ), 0.0 ), p )
  );
}`;

const POSE = /* glsl */ `
int person = int( getIndirectIndex( gl_DrawID ) );
vec4 pose = texelFetch( uPeople, ivec2( 0, person ), 0 );
vec3 poseA = poseAt( joints.x, pose.x, position ) * joints.z + poseAt( joints.y, pose.x, position ) * joints.w;
vec3 poseB = poseAt( joints.x, pose.y, position ) * joints.z + poseAt( joints.y, pose.y, position ) * joints.w;
vec3 transformed = mix( poseA, poseB, pose.z );
int slot = int( tone.a + 0.5 );
// Without a hat all its triangles shrink to one point.
if ( slot == ${HAT} && texelFetch( uPeople, ivec2( ${HAT}, person ), 0 ).a < 0.5 ) transformed = vec3( 0.0 );`;

function poseInShader(material: Material, textures: { poses: DataTexture; people: DataTexture }, colours: boolean): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPoses = { value: textures.poses };
    shader.uniforms.uPeople = { value: textures.people };
    shader.vertexShader = shader.vertexShader.replace("#include <batching_pars_vertex>", DECLARATIONS).replace("#include <begin_vertex>", POSE);
    if (!colours) return;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTone;\nvarying float vPresence;")
      // The fragment shader finds the normal of each flat triangle itself; this one only shifts the shadow lookup.
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );")
      .replace(
        "int slot = int( tone.a + 0.5 );",
        `int slot = int( tone.a + 0.5 );
vPresence = pose.w;
vTone = slot == 0 ? tone.rgb : tone.rgb * texelFetch( uPeople, ivec2( slot, person ), 0 ).rgb;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTone;\nvarying float vPresence;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vTone;")
      .replace(
        "#include <clipping_planes_fragment>",
        // Comes and goes as a fine pattern: no transparency sorting.
        `#include <clipping_planes_fragment>
if ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) >= vPresence ) discard;`,
      );
  };
  material.customProgramCacheKey = () => (colours ? "city-people" : "city-people-depth");
}

export interface PersonMaterials {
  surface: MeshStandardMaterial;
  depth: MeshDepthMaterial;
}

/** Materials that pose and colour every person of a BatchedMesh from two textures. */
export function createPersonMaterials(poses: DataTexture, people: DataTexture): PersonMaterials {
  const surface = new MeshStandardMaterial({ roughness: 0.85, metalness: 0, flatShading: true });
  const depth = new MeshDepthMaterial();
  poseInShader(surface, { poses, people }, true);
  poseInShader(depth, { poses, people }, false);
  return { surface: addLamplight(surface), depth };
}

import { Color, Vector2, Vector3, type MeshStandardMaterial } from "three";

/** One set of values for every outdoor material: changing them costs nothing per material. */
export const climateUniforms = {
  /** Snow on what faces the sky, water on it: 0 to 1. */
  uSnow: { value: 0 },
  uWet: { value: 0 },
  /** Wind in m/s along x and z, and the seconds it has been blowing. */
  uWind: { value: new Vector2() },
  uWindTime: { value: 0 },
  /** Two colours the leaves turn to, and how far they have turned. */
  uLeafA: { value: new Color("#ffffff") },
  uLeafB: { value: new Color("#ffffff") },
  uLeafTurn: { value: 0 },
  /** Share of the leaves that have fallen. */
  uLeafLoss: { value: 0 },
  uGrassTint: { value: new Vector3(1, 1, 1) },
  /** Strength of the festive bulbs and ornaments. */
  uGlow: { value: 0 },
};

export interface ClimateOptions {
  /** `road`: traffic clears the snow. `grass`, `leaves`: turn with the seasons. `greens`: only what is green does.
   *  `crowns`: whole trees in one colour each; what is green or in blossom turns and falls, trunks and blue firs stay. */
  surface?: "plain" | "water" | "road" | "grass" | "leaves" | "greens" | "crowns";
  /** Bends with the wind, more the higher it is above the origin of its piece. */
  sways?: boolean;
}

const VERTEX_COMMON = /* glsl */ `#include <common>
varying vec3 vOutdoors;
uniform vec2 uWind;
uniform float uWindTime;`;

const PLACE = /* glsl */ `#include <project_vertex>
{
  vec4 outdoors = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    outdoors = batchingMatrix * outdoors;
  #endif
  #ifdef USE_INSTANCING
    outdoors = instanceMatrix * outdoors;
  #endif
  outdoors = modelMatrix * outdoors;
  vOutdoors = outdoors.xyz;
  SWAY
}`;

const SWAY = /* glsl */ `
  float bend = smoothstep( 0.2, 5.0, transformed.y );
  float blow = min( length( uWind ), 14.0 );
  if ( blow > 0.05 ) {
    float gust = 0.6 + 0.4 * sin( uWindTime * 0.9 + dot( outdoors.xz, vec2( 0.11, 0.07 ) ) );
    float flutter = sin( uWindTime * ( 2.2 + blow * 0.25 ) + dot( outdoors.xyz, vec3( 1.7, 1.3, 2.1 ) ) );
    vec2 lean = uWind * bend * ( 0.016 * gust + 0.007 * flutter );
    mvPosition.xyz += ( viewMatrix * vec4( lean.x, 0.0, lean.y, 0.0 ) ).xyz;
    gl_Position = projectionMatrix * mvPosition;
  }`;

const FRAGMENT_COMMON = /* glsl */ `#include <common>
varying vec3 vOutdoors;
uniform float uSnow;
uniform float uWet;
uniform vec3 uLeafA;
uniform vec3 uLeafB;
uniform float uLeafTurn;
uniform float uLeafLoss;
uniform vec3 uGrassTint;
float outdoorHash( vec2 p ) {
  vec3 q = fract( vec3( p.xyx ) * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return fract( ( q.x + q.y ) * q.z );
}
float outdoorNoise( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( outdoorHash( i ), outdoorHash( i + vec2( 1.0, 0.0 ) ), f.x ),
    mix( outdoorHash( i + vec2( 0.0, 1.0 ) ), outdoorHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}`;

const TURN = /* glsl */ `
  vec3 turned = mix( uLeafA, uLeafB, smoothstep( 0.3, 0.7, outdoorNoise( vOutdoors.xz / 6.0 ) ) );
  float shade = clamp( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) / 0.13, 0.55, 1.35 );
  diffuseColor.rgb = mix( diffuseColor.rgb, turned * shade, uLeafTurn );`;

const FALL = /* glsl */ `
  if ( uLeafLoss > 0.0 ) {
    vec2 cell = floor( vec2( vOutdoors.x + vOutdoors.y * 0.73, vOutdoors.z - vOutdoors.y * 0.61 ) * 5.0 );
    if ( outdoorHash( cell + floor( vOutdoors.y * 5.0 ) * 17.0 ) < uLeafLoss ) discard;
  }`;

const SEASON: Record<NonNullable<ClimateOptions["surface"]>, string> = {
  plain: "",
  water: "",
  road: "",
  grass: "diffuseColor.rgb *= uGrassTint;",
  leaves: FALL + TURN,
  greens: `if ( diffuseColor.g > diffuseColor.r * 1.12 && diffuseColor.g > diffuseColor.b * 1.2 ) {${TURN}}`,
  crowns: `if ( ( diffuseColor.g > diffuseColor.r * 1.12 && diffuseColor.g > diffuseColor.b * 1.2 ) || ( diffuseColor.b > diffuseColor.g * 1.3 && diffuseColor.r > diffuseColor.g * 1.6 ) ) {${FALL}${TURN}}`,
};

const PUDDLE = /* glsl */ `if ( up > 0.95 ) {
      float low = outdoorNoise( vOutdoors.xz * 0.55 ) * 0.75 + outdoorNoise( vOutdoors.xz * 2.1 ) * 0.25;
      puddle = smoothstep( 0.95, 1.0, up ) * smoothstep( 0.72 - 0.4 * uWet, 0.86 - 0.3 * uWet, low ) * uWet;
    }`;

const weather = (road: boolean, soaks: boolean) => /* glsl */ `
if ( uSnow + uWet > 0.001 ) {
  float up = inverseTransformDirection( nonPerturbedNormal, viewMatrix ).y;
  if ( uWet > 0.001 ) {
    float open = uWet * ( 0.35 + 0.65 * smoothstep( 0.2, 0.9, up ) );
    // Water gathers in the low spots of flat ground and lies there as a smooth film; lawns and leaves only get darker.
    float puddle = 0.0;
    ${soaks ? "" : PUDDLE}
    diffuseColor.rgb *= 1.0 - ${soaks ? "0.3" : "0.42"} * open - 0.2 * puddle;
    roughnessFactor = mix( roughnessFactor, min( roughnessFactor, ${soaks ? "0.75" : "0.42"} ), open );
    roughnessFactor = mix( roughnessFactor, 0.07, puddle );
    normal = normalize( mix( normal, nonPerturbedNormal, max( puddle, open * 0.5 ) ) );
  }
  if ( uSnow > 0.001 && up > 0.3 ) {
    float patches = outdoorNoise( vOutdoors.xz * 0.38 ) * 0.6 + outdoorNoise( vOutdoors.xz * 1.9 ) * 0.4;
    float amount = ${road ? "uSnow * 0.62" : "uSnow"};
    float lying = smoothstep( 1.0 - amount * 1.25, 1.22 - amount * 1.1, patches + 0.12 ) * smoothstep( 0.3, 0.7, up );
    // A thin first layer greys everything before the patches close.
    lying = max( lying, amount * 0.3 * smoothstep( 0.4, 0.9, up ) );
    // Drifts: soft hollows a little bluer than the crests.
    float drift = outdoorNoise( vOutdoors.xz * 0.9 + 3.7 ) * 0.7 + outdoorNoise( vOutdoors.xz * 4.3 ) * 0.3;
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.80, 0.87, 0.97 ), vec3( 0.97, 0.98, 1.0 ), smoothstep( 0.25, 0.7, drift ) )${road ? " * 0.8" : ""}, lying );
    // Lamps and lines in the ground shine through only faintly.
    totalEmissiveRadiance *= 1.0 - 0.75 * lying;
    roughnessFactor = mix( roughnessFactor, 0.9, lying );
    metalnessFactor *= 1.0 - lying;
    normal = normalize( mix( normal, nonPerturbedNormal, lying * 0.8 ) );
  }
}
#include <lights_physical_fragment>`;

/**
 * Lets a standard material take part in the weather and the seasons, on top of whatever patches it has. Outdoor
 * materials only: rooms have materials of their own, so it never snows on a desk.
 */
export function applyClimate(material: MeshStandardMaterial, { surface = "plain", sways = false }: ClimateOptions = {}): MeshStandardMaterial {
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    Object.assign(shader.uniforms, climateUniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", VERTEX_COMMON)
      .replace("#include <project_vertex>", PLACE.replace("SWAY", sways ? SWAY : ""));
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FRAGMENT_COMMON)
      .replace("#include <roughnessmap_fragment>", `${SEASON[surface]}\n#include <roughnessmap_fragment>`)
      .replace("#include <lights_physical_fragment>", surface === "water" ? "#include <lights_physical_fragment>" : weather(surface === "road", surface === "grass" || surface === "leaves"));
  };
  material.customProgramCacheKey = () => `${key}|climate-${surface}${sways ? "-sways" : ""}`;
  return material;
}

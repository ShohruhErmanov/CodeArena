import { Color, Vector2, Vector3, type MeshStandardMaterial } from "three";

/** One set of values for every outdoor material: changing them costs nothing per material. */
export const climateUniforms = {
  /** Snow on what faces the sky, water on it: 0 to 1. */
  uSnow: { value: 0 },
  uWet: { value: 0 },
  /** Ice on roads, and how far the snow has turned to slush. */
  uIce: { value: 0 },
  uSlush: { value: 0 },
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

type Surface = NonNullable<ClimateOptions["surface"]>;
const isPlant = (surface: Surface) => surface === "leaves" || surface === "crowns";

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
uniform float uIce;
uniform float uSlush;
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
}
// The same noise with its slope, so that a relief needs no further samples.
vec3 outdoorRelief( vec2 p ) {
  vec2 i = floor( p );
  vec2 f = fract( p );
  vec2 u = f * f * ( 3.0 - 2.0 * f );
  vec2 du = 6.0 * f * ( 1.0 - f );
  float a = outdoorHash( i );
  float b = outdoorHash( i + vec2( 1.0, 0.0 ) );
  float c = outdoorHash( i + vec2( 0.0, 1.0 ) );
  float d = outdoorHash( i + vec2( 1.0, 1.0 ) );
  float k = a - b - c + d;
  return vec3( a + ( b - a ) * u.x + ( c - a ) * u.y + k * u.x * u.y, du * ( vec2( b - a, c - a ) + k * u.yx ) );
}`;

const TURN = /* glsl */ `
  vec3 turned = mix( uLeafA, uLeafB, smoothstep( 0.3, 0.7, outdoorNoise( vOutdoors.xz / 6.0 ) ) );
  float shade = clamp( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) / 0.13, 0.55, 1.35 );
  diffuseColor.rgb = mix( diffuseColor.rgb, turned * shade, uLeafTurn );`;

const FALL = /* glsl */ `
  if ( uLeafLoss > 0.0 ) {
    // Two grains seen from different sides, so that the gaps are ragged like twigs and never line up with a facet.
    float leaf = outdoorNoise( vOutdoors.xz * 6.0 + vOutdoors.y * vec2( 4.8, -4.0 ) ) * 0.45
      + outdoorNoise( vec2( vOutdoors.x * 15.0 + vOutdoors.z * 12.0, vOutdoors.y * 19.0 ) ) * 0.55;
    if ( leaf < mix( 0.12, 0.8, uLeafLoss ) ) discard;
  }`;

const SEASON: Record<Surface, string> = {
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

/** Snow on crowns: it loads what faces the sky, breaks off raggedly below, and dusts the sides. */
const SNOW_ON_PLANTS = /* glsl */ `
    vec2 at = vOutdoors.xz + vOutdoors.y * vec2( 0.73, -0.61 );
    vec3 clump = outdoorRelief( at * 1.3 );
    vec3 twig = outdoorRelief( at * 6.1 ) * near;
    float height = clump.x * 0.65 + twig.x * 0.35 + 0.175 * ( 1.0 - near );
    vec2 slope = clump.yz * 0.5 + twig.yz * 0.45;
    float depth = up - 0.66 + uSnow * 0.65 + ( height - 0.5 ) * 0.9;
    float lying = smoothstep( 0.0, 0.16, depth );
    float dusting = uSnow * smoothstep( -0.3, 0.6, up ) * smoothstep( 0.35, 0.75, height );`;

/** Snow on the ground, roofs and furniture: wide drifts, worn through where they are thinnest. */
const snowOnGround = (surface: Surface) => /* glsl */ `
    vec3 wide = outdoorRelief( vOutdoors.xz * 0.13 );
    vec3 drift = outdoorRelief( vOutdoors.xz * 0.62 + 3.7 );
    vec3 lump = outdoorRelief( vOutdoors.xz * 2.7 );
    vec3 crumb = outdoorRelief( vOutdoors.xz * 11.0 ) * near;
    float height = wide.x * 0.36 + drift.x * 0.32 + lump.x * 0.2 + crumb.x * 0.12 + 0.06 * ( 1.0 - near );
    vec2 slope = drift.yz * 0.42 + lump.yz * 0.5 + crumb.yz * 0.34;
    // Pitched roofs keep what feet clear off the paving, and blades hold it better than stone.
    float held = 0.13 * smoothstep( 0.995, 0.96, up )${surface === "grass" ? " + 0.07" : ""};
    float depth = ( height - 0.76 + held + amount * 0.72 ) * smoothstep( 0.3, 0.7, up );
    float lying = smoothstep( 0.0, 0.1, depth );
    // Beside the drifts only a little of it has caught between the blades and the stones.
    float dusting = amount * smoothstep( 0.4, 0.9, up ) * ( 0.12 + 0.4 * smoothstep( 0.35, 0.8, lump.x * 0.5 + crumb.x * 0.5 ) );`;

const snow = (surface: Surface) => /* glsl */ `if ( uSnow > 0.001 && up > ${isPlant(surface) ? "-0.3" : "0.3"} ) {
    float amount = ${surface === "road" ? "uSnow * 0.62" : "uSnow"};
    // Fine grain is smaller than a pixel further away, and would only flicker there.
    float away = length( vViewPosition );
    float near = 1.0 - smoothstep( 14.0, 45.0, away );
    ${isPlant(surface) ? SNOW_ON_PLANTS : snowOnGround(surface)}
    float cover = max( lying, min( dusting, 0.55 ) );
    // The rim is thin and lets the ground through; hollows get their light from the sky alone.
    float rim = lying * ( 1.0 - lying ) * 4.0;
    vec3 white = mix( vec3( 0.60, 0.69, 0.83 ), vec3( 0.95, 0.96, 0.98 ), smoothstep( 0.32, 0.62, height ) );
    white *= mix( 0.84, 1.0, smoothstep( 0.0, 0.3, depth ) );
    ${surface === "road" ? "white *= vec3( 0.74, 0.73, 0.72 );" : ""}
    // Slush is snow full of water: grey, and it shines.
    white *= mix( vec3( 1.0 ), vec3( 0.62, 0.62, 0.64 ), uSlush );
    diffuseColor.rgb = mix( diffuseColor.rgb, white, cover );
    // Lamps and lines in the ground shine through only faintly.
    totalEmissiveRadiance *= 1.0 - 0.75 * lying;
    roughnessFactor = mix( roughnessFactor, mix( 0.88, 0.32, uSlush ), cover );
    metalnessFactor *= 1.0 - cover;
    // The relief is lit like any surface: crests catch the low sun, and the edge of a drift falls away.
    vec3 relief = vec3( -slope.x, 0.0, -slope.y ) * ( 0.75 + 0.9 * rim ) * lying;
    // Single crystals turned at random flash as one walks past.
    vec2 crystal = floor( vOutdoors.xz * 55.0 );
    float glint = step( 0.985, outdoorHash( crystal ) ) * lying * ( 1.0 - smoothstep( 5.0, 13.0, away ) );
    relief.xz += ( vec2( outdoorHash( crystal + 7.3 ), outdoorHash( crystal + 19.1 ) ) - 0.5 ) * 1.6 * glint;
    roughnessFactor = mix( roughnessFactor, 0.22, glint );
    normal = normalize( mix( normal, nonPerturbedNormal, lying * 0.85 ) + ( viewMatrix * vec4( relief, 0.0 ) ).xyz );
  }`;

/** Ice on the road: patches that turn smooth and a little blue. roadSurface.ts puts the same ice under the tyres. */
const ICE = /* glsl */ `if ( uIce > 0.001 && up > 0.95 ) {
    float icy = smoothstep( 0.7 - 0.62 * uIce, 0.8 - 0.52 * uIce, outdoorNoise( vOutdoors.xz * 0.4 + 11.3 ) ) * min( 1.0, uIce * 2.5 );
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.7 + vec3( 0.13, 0.16, 0.2 ), icy * 0.55 );
    roughnessFactor = mix( roughnessFactor, 0.1 + 0.12 * outdoorNoise( vOutdoors.xz * 3.1 ), icy );
    normal = normalize( mix( normal, nonPerturbedNormal, icy * 0.9 ) );
  }`;

const weather = (surface: Surface, soaks: boolean) => /* glsl */ `
if ( uSnow + uWet + uIce > 0.001 ) {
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
  ${snow(surface)}
  ${surface === "road" ? ICE : ""}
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
      .replace("#include <lights_physical_fragment>", surface === "water" ? "#include <lights_physical_fragment>" : weather(surface, surface === "grass" || surface === "leaves"));
  };
  material.customProgramCacheKey = () => `${key}|climate-${surface}${sways ? "-sways" : ""}`;
  return material;
}

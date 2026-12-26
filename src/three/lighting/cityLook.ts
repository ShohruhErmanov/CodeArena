import { ShaderChunk } from "three";

/**
 * The colour look of the city: AgX with a grade. Plain AgX keeps every light in range but hands back a flat, pale picture
 * that is meant to be graded afterwards (Blender calls that step the "look"). The grade works inside the curve, where AgX
 * has already bent bright colours towards white, so highlights cannot burn out and blacks stay open.
 */
const GRADE = /* glsl */ `
	{
		float luma = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
		float spread = max( color.r, max( color.g, color.b ) ) - min( color.r, min( color.g, color.b ) );
		// Vibrance: pale colours gain much, those that are already strong little, so nothing turns neon.
		color = luma + ( color - luma ) * mix( 1.46, 1.12, smoothstep( 0.05, 0.5, spread ) );
		// Contrast around the middle, with a little lift in the light half.
		color = pow( max( color, vec3( 0.0 ) ) * 1.045, vec3( 1.16 ) );
	}`;

/** Between the curve and the way back to the screen's primaries. */
const SLOT = "color = AgXOutsetMatrix * color;";
const EMPTY = "vec3 CustomToneMapping( vec3 color ) { return color; }";

/** three.js fades to fog along a straight smoothstep; the air of a clear day keeps the middle distance crisper. */
const FOG = "float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );";
const AIR = "float fogFactor = pow( smoothstep( fogNear, fogFar, vFogDepth ), 1.35 );";

/** Writes the look into three.js's slot for a tone curve of one's own. Runs once, before any material is compiled. */
export function installCityLook(): void {
  const chunk = ShaderChunk.tonemapping_pars_fragment;
  if (chunk.includes("CityLook")) return;
  const start = chunk.indexOf("vec3 AgXToneMapping( vec3 color ) {");
  const agx = chunk.slice(start, chunk.indexOf("\n}", start) + 2);
  if (start < 0 || !agx.includes(SLOT) || !chunk.includes(EMPTY) || !ShaderChunk.fog_fragment.includes(FOG)) {
    throw new Error("cityLook: the tone mapping or fog shader of three.js changed");
  }
  ShaderChunk.tonemapping_pars_fragment = chunk.replace(
    EMPTY,
    `${agx.replace("AgXToneMapping", "CityLook").replace(SLOT, `${GRADE}\n\t${SLOT}`)}\nvec3 CustomToneMapping( vec3 color ) { return CityLook( color ); }`,
  );
  ShaderChunk.fog_fragment = ShaderChunk.fog_fragment.replace(FOG, AIR);
}

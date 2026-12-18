import { ShaderChunk } from "three";

const HARD_EDGE = "return mix( 1.0, shadow, shadowIntensity );";
const SOFT_EDGE = `vec2 shadowEdge = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
			float shadowFade = smoothstep( 0.0, 0.12, min( shadowEdge.x, shadowEdge.y ) );
			return mix( 1.0, shadow, shadowIntensity * shadowFade );`;

/**
 * Lets directional shadows fade out towards the border of the shadow map instead of ending in a straight
 * cut across the ground. Runs once, before any material is compiled; three.js has no option for this.
 */
export function installShadowFade(): void {
  const chunk = ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes("shadowFade")) return;
  if (!chunk.includes(HARD_EDGE)) {
    console.warn("shadowFade: the shadow shader changed; shadows end in a hard edge.");
    return;
  }
  ShaderChunk.shadowmap_pars_fragment = chunk.replaceAll(HARD_EDGE, SOFT_EDGE);
}

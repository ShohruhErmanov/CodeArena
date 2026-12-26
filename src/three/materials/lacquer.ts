import type { Material, MeshStandardMaterial } from "three";

const done = new WeakSet<Material>();

/**
 * The clear coat of a car: a second, mirror-smooth layer over the paint that reflects the sky, most at a slant. It costs
 * one look into the environment map; three.js's MeshPhysicalMaterial would do several more things for every light. What is
 * rough (tyres, cloth, rubber) gets none, so one material may hold a whole car.
 */
const COAT = /* glsl */ `
#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
{
  float smoothCoat = 1.0 - smoothstep( 0.3, 0.55, roughnessFactor );
  if ( smoothCoat > 0.0 ) {
    vec3 seen = normalize( vViewPosition );
    float slant = pow( 1.0 - clamp( dot( seen, normal ), 0.0, 1.0 ), 5.0 );
    outgoingLight = mix( outgoingLight, getIBLRadiance( seen, normal, 0.03 ), ( 0.045 + 0.8 * slant ) * smoothCoat );
  }
}
#endif
#include <opaque_fragment>`;

/** Adds the clear coat on top of whatever the material already does. Safe to call again. */
export function addLacquer<M extends MeshStandardMaterial>(material: M): M {
  if (done.has(material)) return material;
  done.add(material);
  const compile = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", COAT);
  };
  material.customProgramCacheKey = () => `${key}|lacquer`;
  material.needsUpdate = true;
  return material;
}

import { Vector3, type Camera, type MeshStandardMaterial } from "three";

/** Radii in metres around the line of sight: fully open inside, untouched outside. */
const OPEN = { inner: 0.7, outer: 1.9 } as const;

/**
 * Dissolves a material where it stands between the camera and a focus point, so tree crowns never hide
 * the player. The opening is dithered: no transparency sorting, and shadows stay complete.
 */
export class SeeThrough {
  /** Focus in camera space. Zero length switches the effect off. */
  private readonly focus = { value: new Vector3() };

  readonly apply = (material: MeshStandardMaterial): void => {
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      shader.uniforms.uSeeThroughFocus = this.focus;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uSeeThroughFocus;")
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
          float sightLength = length( uSeeThroughFocus );
          if ( sightLength > 0.0 ) {
            vec3 sight = uSeeThroughFocus / sightLength;
            float along = dot( - vViewPosition, sight );
            float away = length( - vViewPosition - sight * along );
            float open = ( 1.0 - smoothstep( ${OPEN.inner.toFixed(2)}, ${OPEN.outer.toFixed(2)}, away ) )
              * ( 1.0 - smoothstep( sightLength - 1.2, sightLength - 0.3, along ) );
            float dither = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
            if ( open > dither ) discard;
          }`,
        );
    };
    material.customProgramCacheKey = () => `${key}|see-through`;
  };

  /** Call once per frame; `target` is the player's position (feet) or null when nobody is followed. */
  update(camera: Camera, target: Vector3 | null): void {
    if (!target) {
      this.focus.value.set(0, 0, 0);
      return;
    }
    this.focus.value.copy(target).setY(target.y + 1.1).applyMatrix4(camera.matrixWorldInverse);
  }
}

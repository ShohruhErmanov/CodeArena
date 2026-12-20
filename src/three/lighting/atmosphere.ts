import { AgXToneMapping, BackSide, Color, ShaderMaterial, type WebGLRenderer } from "three";
import data from "./atmosphere.json";

/** Blue-hour light shared with the Blender review renders. */
export const atmosphere = {
  ...data,
  key: { ...data.key, offset: data.key.offset as [number, number, number] },
};

const STOPS = data.sky.length;

const vertexShader = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDirection = worldPosition.xyz - cameraPosition;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
    gl_Position.z = gl_Position.w; // keep the dome on the far plane
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 stopColors[${STOPS}];
  uniform float stopHeights[${STOPS}];
  uniform float strength;
  varying vec3 vWorldDirection;
  void main() {
    float h = normalize(vWorldDirection).y;
    vec3 color = stopColors[0];
    for (int i = 1; i < ${STOPS}; i++) {
      color = mix(color, stopColors[i], clamp((h - stopHeights[i - 1]) / (stopHeights[i] - stopHeights[i - 1]), 0.0, 1.0));
    }
    gl_FragColor = vec4(color * strength, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Gradient sky for the visible dome and for the baked environment map, so
 * reflections and ambient light always agree with what the player sees.
 */
export function createSkyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      stopColors: { value: data.sky.map((stop) => new Color(stop.color)) },
      stopHeights: { value: data.sky.map((stop) => stop.at) },
      strength: { value: data.skyStrength },
    },
  });
}

/** AgX is also the Blender view transform, so a review render predicts the in-app look. */
export function applyToneMapping(renderer: WebGLRenderer): void {
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = data.exposure;
}

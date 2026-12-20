import { AgXToneMapping, BackSide, Color, ShaderMaterial, type WebGLRenderer } from "three";
import data from "./atmosphere.json";

/** Daylight light shared with the Blender review renders. */
export const atmosphere = {
  ...data,
  key: { ...data.key, offset: data.key.offset as [number, number, number] },
};

export const lightModes = ["day", "golden", "night"] as const;
export type LightMode = (typeof lightModes)[number];

function variant(colors: string[], strength: number, offset: [number, number, number], color: string, intensity: number, fog: string, exposure: number) {
  return {
    sky: data.sky.map(({ at }, i) => ({ at, color: colors[i]! })),
    skyStrength: strength,
    key: { offset, color, intensity },
    fog: { ...data.fog, color: fog },
    exposure,
  };
}

export const lighting = {
  day: atmosphere,
  golden: variant(["#423552", "#aa7274", "#ffd18b", "#d6939e", "#334991"], 0.92, [-69, 31, 38], "#ffb465", 4.3, "#efbc9c", 1.22),
  night: variant(["#192538", "#303e6d", "#5776a9", "#172d60", "#060f2c"], 0.74, [38, 55, -42], "#a0cbff", 1.62, "#324c74", 1.34),
} satisfies Record<LightMode, Omit<typeof atmosphere, "$comment">>;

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
  uniform vec3 keyDirection;
  uniform vec3 keyColor;
  uniform float haze;
  varying vec3 vWorldDirection;
  void main() {
    vec3 ray = normalize(vWorldDirection);
    float h = ray.y;
    vec3 color = stopColors[0];
    for (int i = 1; i < ${STOPS}; i++) {
      color = mix(color, stopColors[i], clamp((h - stopHeights[i - 1]) / (stopHeights[i] - stopHeights[i - 1]), 0.0, 1.0));
    }
    // Analytic solar aureole and high cirrus. No extra samplers or light passes.
    float sun = max(dot(normalize(keyDirection), ray), 0.0);
    vec2 p = ray.xz / max(h, 0.04);
    float ribbon = sin(7.0*p.x + 2.0*p.y + sin(p.y*3.0)) + sin(11.0*p.x + 3.4*p.y);
    float veil = smoothstep(0.1, 0.36, h) * (1.0 - smoothstep(0.4, 0.88, h));
    color = mix(color, keyColor, haze * veil * smoothstep(0.5, 2.0, ribbon));
    color += keyColor * (0.32*pow(sun, 8.0) + 1.6*pow(sun, 240.0) + 5.0*smoothstep(0.9997, 0.99986, sun));
    gl_FragColor = vec4(color * strength, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Gradient sky for the visible dome and for the baked environment map, so
 * reflections and ambient light always agree with what the player sees.
 */
export function createSkyMaterial(mode: LightMode = "day"): ShaderMaterial {
  const data = lighting[mode];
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
      keyDirection: { value: data.key.offset },
      keyColor: { value: new Color(data.key.color) },
      haze: { value: mode === "night" ? 0.018 : 0.11 },
    },
  });
}

/** AgX is also the Blender view transform, so a review render predicts the in-app look. */
export function applyToneMapping(renderer: WebGLRenderer): void {
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = data.exposure;
}

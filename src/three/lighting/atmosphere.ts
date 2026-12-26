import { BackSide, Color, CustomToneMapping, MathUtils, ShaderMaterial, Vector2, type WebGLRenderer } from "three";
import data from "./atmosphere.json";
import { installCityLook } from "./cityLook";

installCityLook();

/** Daylight light shared with the Blender review renders. */
export const atmosphere = {
  ...data,
  key: { ...data.key, offset: data.key.offset as [number, number, number] },
  /** Strength of the high cirrus veil. */
  haze: 0.11,
  /** Share of the star field that is out. */
  stars: 0,
  /** Strength of the sun or moon in the sky; clouds hide it. */
  disc: 1,
  /** Share of the sky covered by drawn clouds, and their lit side. */
  clouds: 0,
  cloudColor: "#f4f8fb",
};

export type LightRig = Omit<typeof atmosphere, "$comment">;

export const lightModes = ["day", "golden", "night"] as const;
export type LightMode = (typeof lightModes)[number];

function variant(colors: string[], strength: number, offset: [number, number, number], color: string, intensity: number, fog: string, exposure: number, cloudColor: string, haze = atmosphere.haze, stars = 0): LightRig {
  return {
    sky: data.sky.map(({ at }, i) => ({ at, color: colors[i]! })),
    skyStrength: strength,
    key: { offset, color, intensity },
    fog: { ...data.fog, color: fog },
    exposure,
    haze,
    stars,
    disc: 1,
    clouds: 0,
    cloudColor,
  };
}

export const lighting = {
  day: atmosphere,
  golden: variant(["#4c4340", "#b98a72", "#ffc078", "#e9a68c", "#2f61ba"], 0.92, [-69, 31, 38], "#ffb068", 4.8, "#f0b78e", 1.14, "#ffd0a8"),
  night: variant(["#26272c", "#2c3449", "#44587a", "#1a2c52", "#070e22"], 0.6, [38, 55, -42], "#c6d6f7", 1.05, "#2a3a58", 1.34, "#333f57", 0.018, 1),
} satisfies Record<LightMode, LightRig>;

/** The light between two looks, `t` of the way from one to the other. */
export function mixLighting(from: LightRig, to: LightRig, t: number): LightRig {
  const number = (a: number, b: number) => MathUtils.lerp(a, b, t);
  const color = (a: string, b: string) => `#${new Color(a).lerp(new Color(b), t).getHexString()}`;
  const [x, y, z] = from.key.offset;
  return {
    sky: to.sky.map(({ at, color: c }, i) => ({ at, color: color(from.sky[i]!.color, c) })),
    skyStrength: number(from.skyStrength, to.skyStrength),
    key: {
      offset: [number(x, to.key.offset[0]), number(y, to.key.offset[1]), number(z, to.key.offset[2])],
      color: color(from.key.color, to.key.color),
      intensity: number(from.key.intensity, to.key.intensity),
    },
    fog: { ...to.fog, color: color(from.fog.color, to.fog.color) },
    exposure: number(from.exposure, to.exposure),
    haze: number(from.haze, to.haze),
    stars: number(from.stars, to.stars),
    disc: number(from.disc, to.disc),
    clouds: number(from.clouds, to.clouds),
    cloudColor: color(from.cloudColor, to.cloudColor),
  };
}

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
  uniform float disc;
  uniform float clouds;
  uniform vec3 cloudColor;
  uniform vec2 cloudDrift;
  varying vec3 vWorldDirection;
  float cloudHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float cloudNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(cloudHash(i), cloudHash(i + vec2(1.0, 0.0)), f.x), mix(cloudHash(i + vec2(0.0, 1.0)), cloudHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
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
    color += keyColor * disc * (0.32*pow(sun, 8.0) + 1.6*pow(sun, 240.0) + 5.0*smoothstep(0.9997, 0.99986, sun));
    if (clouds > 0.01 && h > 0.0) {
      vec2 q = ray.xz / (h + 0.18) * 1.7 + cloudDrift;
      float body = cloudNoise(q) * 0.55 + cloudNoise(q * 2.3 + 4.1) * 0.29 + cloudNoise(q * 5.1 + 9.7) * 0.16;
      float open = mix(0.82, 0.12, clouds);
      float cover = smoothstep(open, open + 0.24, body) * smoothstep(0.015, 0.16, h);
      // Thick parts are darker underneath; the side towards the sun is brighter.
      vec3 cloud = cloudColor * (1.04 - 0.34 * smoothstep(open + 0.1, open + 0.55, body)) + keyColor * disc * 0.12 * pow(sun, 3.0);
      color = mix(color, cloud, cover * 0.92);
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
export function createSkyMaterial(data: LightRig = lighting.day): ShaderMaterial {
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
      haze: { value: data.haze },
      disc: { value: data.disc },
      clouds: { value: data.clouds },
      cloudColor: { value: new Color(data.cloudColor) },
      cloudDrift: { value: new Vector2() },
    },
  });
}

/**
 * The sky as a source of light: less blue than it looks. Most of it reaches the ground after bouncing off walls and
 * streets, which this city does not work out, and without that every shadow would be navy.
 */
export function skyAsLight(rig: LightRig): LightRig {
  const soften = (hex: string) => {
    const color = new Color(hex);
    const grey = color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
    return `#${color.lerp(new Color(grey * 1.02, grey, grey * 0.96), 0.42).getHexString()}`;
  };
  return { ...rig, sky: rig.sky.map(({ at, color }) => ({ at, color: soften(color) })), skyStrength: rig.skyStrength * 1.14 };
}

/** Repaints a sky made by `createSkyMaterial`. */
export function paintSky({ uniforms }: ShaderMaterial, rig: LightRig): void {
  uniforms.stopColors!.value = rig.sky.map((stop) => new Color(stop.color));
  uniforms.strength!.value = rig.skyStrength;
  uniforms.keyDirection!.value = rig.key.offset;
  uniforms.keyColor!.value = new Color(rig.key.color);
  uniforms.haze!.value = rig.haze;
  uniforms.disc!.value = rig.disc;
  uniforms.clouds!.value = rig.clouds;
  uniforms.cloudColor!.value = new Color(rig.cloudColor);
}

/** Moves the drawn clouds; `x` and `z` in the direction of the wind. */
export function driftClouds({ uniforms }: ShaderMaterial, x: number, z: number): void {
  const drift = uniforms.cloudDrift!.value as Vector2;
  // The clouds are looked up against the wind, so they travel with it.
  drift.set(drift.x - x, drift.y - z);
}

/** AgX with the city's grade (cityLook.ts). Blender review renders use AgX without it, so they look paler than the app. */
export function applyToneMapping(renderer: WebGLRenderer): void {
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = data.exposure;
}

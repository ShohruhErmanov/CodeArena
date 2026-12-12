import { BackSide, Color, ShaderMaterial } from "three";
import { palette } from "@/three/materials/palette";
import { useDisposables } from "@/three/utils/useDisposables";

const vertexShader = /* glsl */ `
  varying vec3 vWorldDirection;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(worldPosition.xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
    gl_Position.z = gl_Position.w; // keep the dome on the far plane
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 zenithColor;
  uniform vec3 horizonColor;
  uniform vec3 glowColor;
  varying vec3 vWorldDirection;
  void main() {
    float h = clamp(vWorldDirection.y, -1.0, 1.0);
    float t = smoothstep(-0.05, 0.6, h);
    vec3 color = mix(horizonColor, zenithColor, t);
    // faint violet band just above the horizon
    float band = exp(-pow((h - 0.06) * 9.0, 2.0)) * 0.35;
    color += glowColor * band;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Gradient night sky: one draw call, no textures, no per-frame work. */
export function SkyDome() {
  const { material } = useDisposables(() => ({
    material: new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: BackSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      uniforms: {
        zenithColor: { value: new Color(palette.void) },
        horizonColor: { value: new Color(palette.navyHorizon) },
        glowColor: { value: new Color(palette.violetSoft) },
      },
    }),
  }));

  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[450, 32, 16]} />
    </mesh>
  );
}

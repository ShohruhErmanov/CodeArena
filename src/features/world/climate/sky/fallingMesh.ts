import type { Vector4 } from "three";
import { BufferAttribute, Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from "three";
import { createRandom } from "@/three/utils/random";

export type Falling = "rain" | "snow" | "leaves";

/** Size of the box around the camera that is filled, metres. Particles leaving one side come back on the other. */
const BOX: Record<Falling, readonly [number, number, number]> = { rain: [24, 15, 24], snow: [22, 13, 22], leaves: [30, 8, 30] };

const PLACE = /* glsl */ `
  attribute vec4 seed;
  uniform vec3 uBox;
  uniform vec3 uFallen;
  uniform vec3 uVelocity;
  uniform float uTime;
  uniform vec4 uRoom;
  varying vec2 vUv;
  varying float vFade;
  varying float vSeed;
  void main() {
    vUv = position.xy;
    vSeed = seed.w;
    float pace = 0.85 + 0.3 * seed.w;
    vec3 at = cameraPosition + mod( seed.xyz * uBox + uFallen * pace - cameraPosition, uBox ) - 0.5 * uBox;
    float away = distance( at, cameraPosition );
    vFade = smoothstep( 1.2, 3.0, away ) * ( 1.0 - smoothstep( 0.36 * uBox.x, 0.5 * uBox.x, away ) );
    // Nothing falls through the ceiling of the building with open rooms.
    if ( at.x > uRoom.x && at.x < uRoom.y && at.z > uRoom.z && at.z < uRoom.w ) vFade = 0.0;
    SHAPE
    if ( vFade <= 0.0 || at.y < 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
  }`;

const SHAPE: Record<Falling, string> = {
  rain: /* glsl */ `
    vec3 along = normalize( uVelocity );
    vec3 side = normalize( cross( along, at - cameraPosition ) );
    at += along * position.y * ( 0.32 + 0.25 * seed.w ) + side * position.x * 0.0075 * ( 1.0 + away * 0.07 );
    gl_Position = projectionMatrix * viewMatrix * vec4( at, 1.0 );`,
  snow: /* glsl */ `
    at.xz += vec2( sin( uTime * 1.1 + seed.w * 40.0 ), cos( uTime * 0.9 + seed.x * 40.0 ) ) * 0.28;
    vec4 seen = viewMatrix * vec4( at, 1.0 );
    seen.xy += position.xy * ( 0.026 + 0.026 * seed.w );
    gl_Position = projectionMatrix * seen;`,
  leaves: /* glsl */ `
    float spin = uTime * ( 1.2 + 1.6 * seed.w ) + seed.x * 40.0;
    at.xz += vec2( sin( uTime * 0.8 + seed.w * 40.0 ), cos( uTime * 0.7 + seed.z * 40.0 ) ) * 0.6;
    vec3 a = normalize( vec3( cos( spin ), 0.55 * sin( spin * 0.7 ), sin( spin ) ) );
    vec3 b = normalize( cross( a, vec3( 0.3 * sin( spin * 0.6 ), 1.0, 0.2 ) ) );
    at += ( a * position.x * 0.62 + b * position.y ) * ( 0.075 + 0.05 * seed.w );
    gl_Position = projectionMatrix * viewMatrix * vec4( at, 1.0 );`,
};

const PAINT: Record<Falling, string> = {
  rain: "float alpha = 0.34 * ( 1.0 - abs( vUv.x ) ) * smoothstep( 1.0, 0.2, abs( vUv.y ) );\nvec3 color = uColor;",
  snow: "float alpha = 0.92 * smoothstep( 1.0, 0.35, length( vUv ) );\nvec3 color = uColor;",
  leaves: `
    // A pointed oval with a darker rib.
    float edge = abs( vUv.x ) - ( 1.0 - vUv.y * vUv.y ) * ( 0.72 - 0.25 * vUv.y );
    if ( edge > 0.0 ) discard;
    float alpha = 1.0;
    vec3 color = mix( vec3( 0.72, 0.36, 0.05 ), mix( vec3( 0.55, 0.12, 0.03 ), vec3( 0.36, 0.20, 0.07 ), step( 0.7, vSeed ) ), step( 0.4, vSeed ) );
    color *= uColor * ( 0.75 + 0.25 * smoothstep( 0.0, 0.1, abs( vUv.x ) ) );`,
};

/** A fixed number of particles, moved by the graphics card alone: one draw call, nothing to upload per frame. */
export class FallingMesh {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly fallen = new Vector3();
  private readonly velocity = new Vector3(0, -1, 0);
  private readonly color = new Color();

  constructor(kind: Falling, private readonly most: number, room: Vector4) {
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const random = createRandom(20261223);
    geometry.setAttribute("seed", new InstancedBufferAttribute(Float32Array.from({ length: most * 4 }, random), 4));
    geometry.instanceCount = 0;
    const material = new ShaderMaterial({
      uniforms: {
        uBox: { value: new Vector3(...BOX[kind]) },
        uFallen: { value: this.fallen },
        uVelocity: { value: this.velocity },
        uTime: { value: 0 },
        uColor: { value: this.color },
        uRoom: { value: room },
      },
      vertexShader: PLACE.replace("SHAPE", SHAPE[kind]),
      fragmentShader: `uniform vec3 uColor;\nvarying vec2 vUv;\nvarying float vFade;\nvarying float vSeed;\nvoid main() {\n${PAINT[kind]}\ngl_FragColor = vec4( color, alpha * vFade );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
      transparent: true,
      depthWrite: false,
      side: 2,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.name = `falling-${kind}`;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
  }

  /** `amount` from 0 to 1 of the most particles; velocity in m/s. */
  update(amount: number, x: number, y: number, z: number, color: Color, delta: number): void {
    const count = Math.round(this.most * amount);
    this.mesh.visible = count > 0;
    if (count === 0) return;
    this.mesh.geometry.instanceCount = count;
    this.velocity.set(x, y, z);
    this.fallen.addScaledVector(this.velocity, delta);
    this.mesh.material.uniforms.uTime!.value += delta;
    this.color.copy(color);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

import { AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending, DstColorFactor, DynamicDrawUsage, Mesh, type Object3D, OneFactor, Points, ShaderMaterial, SrcColorFactor, ZeroFactor } from "three";
import { effectClock, marks, MOST_MARKS, MOST_PUFFS, puffs, TRACE_LIFE, TRACES, type MarkRing, type PuffRing } from "./contacts";

const glsl = (values: readonly number[]) => values.map((v) => v.toFixed(3)).join(", ");

/** What a trace does to the light of the ground under it: below 1 it darkens, above it brightens. By eye. */
const TINT: Record<(typeof TRACES)[number], readonly [number, number, number]> = {
  rubber: [0.26, 0.26, 0.28],
  wet: [1.2, 1.2, 1.2],
  snow: [0.68, 0.71, 0.77],
  slush: [0.55, 0.55, 0.58],
  ice: [1.25, 1.28, 1.32],
  gravel: [0.72, 0.68, 0.62],
  earth: [0.55, 0.47, 0.38],
};

const MARK_VERTEX = /* glsl */ `
attribute vec3 detail; // strength, trace, time it was made
uniform float uNow;
uniform float uSnow;
varying float vStrength;
varying float vAcross;
varying vec2 vPlace;
varying vec3 vTint;
const float LIFE[ ${TRACES.length} ] = float[]( ${glsl(TRACES.map((t) => TRACE_LIFE[t]))} );
const vec3 TINT[ ${TRACES.length} ] = vec3[]( ${TRACES.map((t) => `vec3( ${glsl(TINT[t])} )`).join(", ")} );
void main() {
  int trace = int( detail.y + 0.5 );
  float left = 1.0 - ( uNow - detail.z ) / LIFE[ trace ];
  vec4 seen = modelViewMatrix * vec4( position, 1.0 );
  vStrength = detail.x * smoothstep( 0.0, 0.45, left ) * ( 1.0 - smoothstep( 90.0, 150.0, -seen.z ) );
  // Snow lies down on what is older than it, and takes its own tracks along when it melts.
  if ( trace == 2 || trace == 3 ) vStrength *= smoothstep( 0.0, 0.15, uSnow );
  else vStrength *= 1.0 - 0.85 * uSnow;
  vTint = TINT[ trace ];
  vAcross = float( gl_VertexID & 1 ) * 2.0 - 1.0;
  vPlace = position.xz;
  gl_Position = projectionMatrix * seen;
}`;

const MARK_FRAGMENT = /* glsl */ `
varying float vStrength;
varying float vAcross;
varying vec2 vPlace;
varying vec3 vTint;
void main() {
  float edge = 1.0 - smoothstep( 0.72, 1.0, abs( vAcross ) );
  // Fine streaks along the way, as the ribs of the tread leave them, uneven from place to place.
  float grain = 0.86 + 0.1 * sin( vAcross * 17.0 ) + 0.04 * sin( vPlace.x * 1.7 + vPlace.y * 2.3 );
  float shown = vStrength * edge * grain;
  if ( shown < 0.004 ) discard;
  // Blended as 2 · ground · mark, so that a mark takes its light from the ground by day and by night.
  gl_FragColor = vec4( mix( vec3( 1.0 ), vTint, shown ) * 0.5, 1.0 );
}`;

/** Sends only what was written since the last frame to the graphics card. */
function upload(attribute: BufferAttribute, from: number, to: number, capacity: number): void {
  const { itemSize } = attribute;
  attribute.clearUpdateRanges();
  if (to - from >= capacity) attribute.addUpdateRange(0, capacity * itemSize);
  else {
    const [first, last] = [from % capacity, to % capacity];
    if (last > first) attribute.addUpdateRange(first * itemSize, (last - first) * itemSize);
    else {
      attribute.addUpdateRange(first * itemSize, (capacity - first) * itemSize);
      if (last > 0) attribute.addUpdateRange(0, last * itemSize);
    }
  }
  attribute.needsUpdate = true;
}

/**
 * Draws an object once while there is still nothing to see on it, behind the loading screen: the graphics driver finishes
 * a shader only at its first draw, which took 130 ms at the first skid. Returns whether that has happened.
 */
function drawnOnce(object: Object3D): () => boolean {
  let drawn = false;
  object.onAfterRender = () => {
    drawn = true;
  };
  return () => drawn;
}

const dynamic = (array: Float32Array, size: number) => new BufferAttribute(array, size).setUsage(DynamicDrawUsage);
const LONGEST = Math.max(...Object.values(TRACE_LIFE));

/** All tyre marks of the city in one draw call. */
export class MarkMesh {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly ring: MarkRing;
  private seen = 0;
  private newest = -LONGEST;
  private readonly ready: () => boolean;

  constructor(ring: MarkRing = marks) {
    this.ring = ring;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", dynamic(ring.position, 3));
    geometry.setAttribute("detail", dynamic(ring.detail, 3));
    const index = new Uint16Array(MOST_MARKS * 6);
    for (let i = 0; i < MOST_MARKS; i += 1) index.set([0, 1, 2, 2, 1, 3].map((c) => i * 4 + c), i * 6);
    geometry.setIndex(new BufferAttribute(index, 1));
    const material = new ShaderMaterial({
      name: "tyre-marks",
      uniforms: { uNow: { value: 0 }, uSnow: { value: 0 } },
      vertexShader: MARK_VERTEX,
      fragmentShader: MARK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      // Above road and lane markings (openworld/materials.ts), below everything that stands on them.
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: DstColorFactor,
      blendDst: SrcColorFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    });
    this.mesh = new Mesh(geometry, material);
    this.mesh.name = "tyre-marks";
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    geometry.setDrawRange(0, 6);
    this.ready = drawnOnce(this.mesh);
  }

  /** `snow`: how much of it lies in the streets, 0 to 1. */
  update(snow: number): void {
    const { ring, mesh } = this;
    const { capacity, written } = ring;
    if (written < this.seen) this.seen = 0; // wiped
    if (written !== this.seen) {
      for (const name of ["position", "detail"]) {
        // Four corners to a mark.
        upload(mesh.geometry.getAttribute(name) as BufferAttribute, this.seen * 4, written * 4, capacity * 4);
      }
      this.seen = written;
      this.newest = effectClock.now;
      mesh.geometry.setDrawRange(0, Math.min(written, capacity) * 6);
    }
    mesh.visible = !this.ready() || (written > 0 && effectClock.now - this.newest < LONGEST);
    mesh.material.uniforms.uNow!.value = effectClock.now;
    mesh.material.uniforms.uSnow!.value = snow;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Per kind (smoke, spray, powder, dust): seconds, size at the start and at the end (m), opacity, rise (m/s², negative falls). */
const PUFF = { life: [2.4, 0.75, 1.3, 2.2], from: [0.35, 0.25, 0.3, 0.4], to: [2.3, 1.1, 1.5, 2.6], opacity: [0.34, 0.2, 0.32, 0.26], rise: [0.35, -4.5, -1.2, 0.1] } as const;

const PUFF_VERTEX = /* glsl */ `
attribute vec3 velocity;
attribute vec3 detail; // kind, strength, birth
uniform float uNow;
uniform float uScale;
varying float vOpacity;
varying float vDust;
const float LIFE[ 4 ] = float[]( ${glsl(PUFF.life)} );
const float FROM[ 4 ] = float[]( ${glsl(PUFF.from)} );
const float TO[ 4 ] = float[]( ${glsl(PUFF.to)} );
const float OPACITY[ 4 ] = float[]( ${glsl(PUFF.opacity)} );
const float RISE[ 4 ] = float[]( ${glsl(PUFF.rise)} );
void main() {
  int kind = int( detail.x + 0.5 );
  float age = uNow - detail.z;
  float u = age / LIFE[ kind ];
  if ( u < 0.0 || u >= 1.0 ) {
    gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
    gl_PointSize = 0.0;
    vOpacity = 0.0;
    vDust = 0.0;
    return;
  }
  // The air slows it down within about half a second.
  vec3 place = position + velocity * ( 1.0 - exp( -2.2 * age ) ) / 2.2;
  place.y = max( position.y - 0.05, place.y + 0.5 * RISE[ kind ] * age * age );
  vec4 seen = modelViewMatrix * vec4( place, 1.0 );
  vOpacity = OPACITY[ kind ] * detail.y * min( 1.0, u * 8.0 ) * ( 1.0 - u ) * smoothstep( 0.6, 2.0, -seen.z );
  vDust = kind == 3 ? 1.0 : 0.0;
  gl_PointSize = min( 220.0, mix( FROM[ kind ], TO[ kind ], sqrt( u ) ) * uScale / max( 0.1, -seen.z ) );
  gl_Position = projectionMatrix * seen;
}`;

const PUFF_FRAGMENT = /* glsl */ `
uniform vec3 uTint;
varying float vOpacity;
varying float vDust;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float soft = max( 0.0, 1.0 - dot( p, p ) );
  float shown = vOpacity * soft * soft;
  if ( shown < 0.004 ) discard;
  gl_FragColor = vec4( uTint * mix( vec3( 1.0 ), vec3( 0.78, 0.68, 0.54 ), vDust ), shown );
  #include <colorspace_fragment>
}`;

const PUFF_LIFE = Math.max(...PUFF.life);

/** Smoke, spray, powder and dust of the tyres in one draw call; the graphics card moves them. */
export class PuffMesh {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly ring: PuffRing;
  private seen = 0;
  private newest = -PUFF_LIFE;
  private readonly ready: () => boolean;

  constructor(ring: PuffRing = puffs) {
    this.ring = ring;
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", dynamic(ring.position, 3));
    geometry.setAttribute("velocity", dynamic(ring.velocity, 3));
    geometry.setAttribute("detail", dynamic(ring.detail, 3));
    const material = new ShaderMaterial({
      name: "tyre-puffs",
      uniforms: { uNow: { value: 0 }, uScale: { value: 500 }, uTint: { value: new Color("#ffffff") } },
      vertexShader: PUFF_VERTEX,
      fragmentShader: PUFF_FRAGMENT,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.points = new Points(geometry, material);
    this.points.name = "tyre-puffs";
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    geometry.setDrawRange(0, 1);
    this.ready = drawnOnce(this.points);
  }

  /** `pixels`: height on the screen of one metre at a distance of one metre. */
  update(pixels: number, tint: Color): void {
    const { ring, points } = this;
    const { capacity, written } = ring;
    if (written < this.seen) this.seen = 0;
    if (written !== this.seen && capacity > 0) {
      for (const name of ["position", "velocity", "detail"]) upload(points.geometry.getAttribute(name) as BufferAttribute, this.seen, written, capacity);
      this.seen = written;
      this.newest = effectClock.now;
      points.geometry.setDrawRange(0, Math.min(written, Math.min(capacity, MOST_PUFFS)));
    }
    points.visible = !this.ready() || (written > 0 && effectClock.now - this.newest < PUFF_LIFE);
    const { uNow, uScale, uTint } = points.material.uniforms;
    uNow!.value = effectClock.now;
    uScale!.value = pixels;
    (uTint!.value as Color).copy(tint);
  }

  dispose(): void {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}

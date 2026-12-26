import {
  AdditiveBlending, BatchedMesh, BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, FloatType, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PlaneGeometry,
  Points, Quaternion, RGBAFormat, ShaderMaterial, Vector3, type Material, type Object3D,
} from "three";
import { createContactShadowGeometry, CONTACT_SHADOW_RADIUS } from "@/features/character/visual/contactShadow";
import { addLamplight } from "@/three/materials/climateMaterial";
import { addLacquer } from "@/three/materials/lacquer";
import { PAINTS, TRAFFIC_CARS, type TrafficCar } from "../config/trafficVehicles";

/** One car as it is drawn in this frame. */
export interface CarView {
  model: number;
  paint: number;
  /** Middle between the axles, height of the road there, heading, slope (nose down positive). */
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Wheels: radians rolled and steered (positive to the left). */
  roll: number;
  steer: number;
  /** Lamps, 0 to 1. */
  brake: number;
  head: number;
  left: number;
  right: number;
  near: boolean;
}

/** Texels per car: wheels and lamps, paint, turn signals. */
const TEXELS = 3;
const NAME = "traffic-cars";

const VERTEX_PARS = /* glsl */ `
#include <batching_pars_vertex>
attribute vec4 tone;
attribute vec4 finish;
attribute vec3 hub;
uniform highp sampler2D uCars;
varying vec3 vTone;
varying vec2 vFinish;
varying vec3 vLamp;
vec3 turnWheel( vec3 p, vec4 state ) {
  float c = cos( state.x );
  float s = sin( state.x );
  p = vec3( p.x, p.y * c - p.z * s, p.y * s + p.z * c );
  if ( finish.x < 2.5 ) {
    c = cos( state.y );
    s = sin( state.y );
    p = vec3( p.x * c + p.z * s, p.y, p.z * c - p.x * s );
  }
  return p;
}
vec3 toLinear( vec3 c ) {
  return mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) );
}`;

/** Without the weather of the other outdoor materials: its snow lies still in the world and would crawl over a moving car. Slots as in scripts/assets/build-traffic-cars.mjs. */
const LOOK = /* glsl */ `
#include <beginnormal_vertex>
int car = int( getIndirectIndex( gl_DrawID ) );
vec4 carState = texelFetch( uCars, ivec2( 0, car ), 0 );
if ( finish.x > 0.5 ) objectNormal = turnWheel( objectNormal, carState );
{
  int slot = int( tone.a + 0.5 );
  vTone = toLinear( tone.rgb );
  if ( slot == 1 ) vTone *= texelFetch( uCars, ivec2( 1, car ), 0 ).rgb;
  vFinish = slot == 1 ? vec2( 0.3, 0.25 ) : finish.yz / 255.0;
  vec4 signals = texelFetch( uCars, ivec2( 2, car ), 0 );
  vLamp = vec3( 0.0 );
  if ( slot == 3 ) vLamp = vec3( 0.9, 0.95, 1.0 ) * ( 0.06 + carState.w * 2.2 );
  else if ( slot == 4 ) vLamp = vec3( 1.0, 0.04, 0.02 ) * ( carState.w * 0.6 + carState.z * 2.0 );
  else if ( slot == 6 ) vLamp = vec3( 1.0, 0.38, 0.02 ) * signals.x * 2.2;
  else if ( slot == 7 ) vLamp = vec3( 1.0, 0.38, 0.02 ) * signals.y * 2.2;
}`;

function carMaterial(state: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: "CA_Traffic", side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCars = { value: state };
    shader.vertexShader = shader.vertexShader
      .replace("#include <batching_pars_vertex>", VERTEX_PARS)
      .replace("#include <beginnormal_vertex>", LOOK)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nif ( finish.x > 0.5 ) transformed = turnWheel( transformed - hub, carState ) + hub;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTone;\nvarying vec2 vFinish;\nvarying vec3 vLamp;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = vTone;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vFinish.x;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vFinish.y;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vLamp;");
  };
  material.customProgramCacheKey = () => NAME;
  return addLacquer(addLamplight(material));
}

/** One mesh of the file as plain floats in the frame of the axles, with the hub of its wheel beside each vertex. */
function readCar(scene: Object3D, name: string, car: TrafficCar): BufferGeometry {
  const node = scene.getObjectByName(name);
  const mesh = node instanceof Mesh ? node : node?.getObjectByProperty("isMesh", true);
  if (!(mesh instanceof Mesh)) throw new Error(`The traffic model has no ${name}`);
  scene.updateMatrixWorld(true);
  const source = mesh.geometry as BufferGeometry;
  const { position, normal, color } = source.attributes;
  const finish = source.attributes._finish;
  if (!position || !normal || !color || !finish || !source.index) throw new Error(`${name} is incomplete`);
  const count = position.count;
  const [points, normals, tones, finishes, hubs] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 4), new Float32Array(count * 4), new Float32Array(count * 3)];
  const p = new Vector3();
  for (let i = 0; i < count; i += 1) {
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    points.set([p.x, p.y, p.z - car.middle], i * 3);
    p.fromBufferAttribute(normal, i).normalize();
    normals.set([p.x, p.y, p.z], i * 3);
    tones.set([color.getX(i), color.getY(i), color.getZ(i), Math.round(color.getW(i) * 255)], i * 4);
    const wheel = Math.round(finish.getX(i));
    finishes.set([wheel, finish.getY(i), finish.getZ(i), 0], i * 4);
    const hub = car.pivots[wheel - 1];
    if (hub) hubs.set([hub[0]!, hub[1]!, hub[2]! - car.middle], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("tone", new BufferAttribute(tones, 4));
  geometry.setAttribute("finish", new BufferAttribute(finishes, 4));
  geometry.setAttribute("hub", new BufferAttribute(hubs, 3));
  geometry.setIndex(Array.from(source.index.array));
  return geometry;
}

/** Middle of the lamps of one slot on one side, for their glow. */
function lampAt(geometry: BufferGeometry, slot: number, side: 1 | -1): Vector3 | null {
  const { position, tone } = geometry.attributes;
  const [low, high] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
  const p = new Vector3();
  for (let i = 0; i < position!.count; i += 1) {
    if (Math.round(tone!.getW(i)) !== slot || position!.getX(i) * side < 0.25) continue;
    p.fromBufferAttribute(position!, i);
    // Tail lamps of some cars reach around the corner; the glow belongs to the part that faces back or forth.
    low.min(p);
    high.max(p);
  }
  if (low.x > high.x) return null;
  const middle = low.clone().add(high).multiplyScalar(0.5);
  middle.z = slot === 3 ? high.z + 0.03 : low.z - 0.03;
  return middle;
}

function batchOf(name: string, geometries: readonly BufferGeometry[], cars: number, material: Material): { mesh: BatchedMesh; ids: number[] } {
  const total = (count: (g: BufferGeometry) => number) => geometries.reduce((sum, g) => sum + count(g), 0);
  const mesh = new BatchedMesh(cars, total((g) => g.attributes.position!.count), total((g) => g.index!.count), material);
  mesh.name = name;
  mesh.frustumCulled = false;
  const ids = geometries.map((g) => mesh.addGeometry(g));
  for (let i = 0; i < cars; i += 1) mesh.setVisibleAt(mesh.addInstance(ids[0]!), false);
  return { mesh, ids };
}

const GLOWS = 6;
const BEAM = { length: 15, width: 6.4, ahead: 0.5, height: 0.05 };

/** Halos of the lamps and light on the road: nothing is lit for real, so any number of cars costs three draw calls. */
class CarLights {
  readonly points: Points;
  readonly beams: InstancedMesh;
  private readonly spots: BufferAttribute;
  private readonly tints: BufferAttribute;
  private readonly glow: ShaderMaterial;
  private readonly beam: ShaderMaterial;

  constructor(cars: number) {
    const geometry = new BufferGeometry();
    this.spots = new BufferAttribute(new Float32Array(cars * GLOWS * 3), 3);
    this.tints = new BufferAttribute(new Float32Array(cars * GLOWS * 4), 4);
    geometry.setAttribute("position", this.spots);
    geometry.setAttribute("tint", this.tints);
    this.glow = new ShaderMaterial({
      uniforms: { uHeight: { value: 800 } },
      vertexShader: /* glsl */ `
        attribute vec4 tint;
        uniform float uHeight;
        varying vec3 vTint;
        void main() {
          vec4 seen = viewMatrix * vec4( position, 1.0 );
          float size = length( tint.rgb ) > 0.001 ? tint.a : 0.0;
          vTint = tint.rgb * ( 1.0 - smoothstep( 120.0, 260.0, -seen.z ) );
          gl_PointSize = min( 180.0, size * uHeight * projectionMatrix[1][1] * 0.5 / max( 0.1, -seen.z ) );
          gl_Position = size > 0.0 ? projectionMatrix * seen : vec4( 0.0, 0.0, 2.0, 1.0 );
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vTint;
        void main() {
          float d = length( gl_PointCoord - 0.5 ) * 2.0;
          float soft = pow( max( 0.0, 1.0 - d ), 2.4 ) + 0.6 * max( 0.0, 1.0 - d * 3.2 );
          gl_FragColor = vec4( vTint * soft, 1.0 );
          #include <colorspace_fragment>
        }`,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.points = new Points(geometry, this.glow);
    this.points.name = "traffic-lamp-glow";
    this.points.frustumCulled = false;
    this.points.onBeforeRender = (renderer) => {
      this.glow.uniforms.uHeight!.value = renderer.domElement.height;
    };
    this.beam = new ShaderMaterial({
      uniforms: { uNight: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vPlace;
        varying float vNear;
        void main() {
          vPlace = uv;
          vec4 seen = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
          vNear = 1.0 - smoothstep( 60.0, 140.0, -seen.z );
          gl_Position = projectionMatrix * seen;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying vec2 vPlace;
        varying float vNear;
        void main() {
          float spread = 0.1 + 0.17 * vPlace.y;
          float cones = exp( -pow( ( vPlace.x - 0.4 ) / spread, 2.0 ) ) + exp( -pow( ( vPlace.x - 0.6 ) / spread, 2.0 ) );
          float light = min( 1.0, cones ) * min( 1.0, vPlace.y * 9.0 ) * pow( 1.0 - vPlace.y, 1.25 ) * min( 1.0, min( vPlace.x, 1.0 - vPlace.x ) * 8.0 );
          gl_FragColor = vec4( vec3( 1.0, 0.95, 0.82 ) * light * uNight * vNear * 0.42, 1.0 );
          #include <colorspace_fragment>
        }`,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const plane = new PlaneGeometry(BEAM.width, BEAM.length).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, BEAM.height, BEAM.length / 2 + BEAM.ahead);
    this.beams = new InstancedMesh(plane, this.beam, cars);
    this.beams.name = "traffic-beams";
    this.beams.frustumCulled = false;
  }

  setNight(share: number): void {
    this.beam.uniforms.uNight!.value = share;
    this.beams.visible = share > 0.02;
  }

  glowAt(index: number, x: number, y: number, z: number, r: number, g: number, b: number, size: number): void {
    this.spots.setXYZ(index, x, y, z);
    this.tints.setXYZW(index, r, g, b, size);
  }

  flush(): void {
    this.spots.needsUpdate = true;
    this.tints.needsUpdate = true;
    this.beams.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.glow.dispose();
    this.beams.removeFromParent();
    this.beams.geometry.dispose();
    this.beams.dispose();
    this.beam.dispose();
  }
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const ONE = new Vector3(1, 1, 1);

/**
 * All cars of the traffic in two draw calls: bodies, and the see-through windows of the near ones. Paint, wheels and lamps
 * of each car come from a small texture. The loaded file is only read, so it can be released on its own.
 */
export class CarBatch {
  readonly objects: readonly Object3D[];
  private readonly bodies: { mesh: BatchedMesh; ids: number[] };
  private readonly windows: { mesh: BatchedMesh; ids: number[] };
  private readonly state: DataTexture;
  private readonly values: Float32Array;
  private readonly lights: CarLights;
  private readonly shadows: InstancedMesh;
  private readonly lamps: (Vector3 | null)[][];
  /** Where the turn signals glow: the outer ends of the same lamps. */
  private readonly corners: (Vector3 | null)[][];
  private readonly shapes: number[];
  private readonly paints = PAINTS.map((p) => new Color(p));
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly slope = new Quaternion();
  private readonly spot = new Vector3();

  constructor(scene: Object3D, private readonly capacity: number, options: { castShadow: boolean; contactOpacity: number }) {
    this.values = new Float32Array(capacity * TEXELS * 4);
    this.state = new DataTexture(this.values, TEXELS, capacity, RGBAFormat, FloatType);
    this.state.minFilter = this.state.magFilter = NearestFilter;
    const bodies = TRAFFIC_CARS.flatMap((car) => [readCar(scene, `${car.id}_Near`, car), readCar(scene, `${car.id}_Far`, car)]);
    const windows = TRAFFIC_CARS.map((car) => readCar(scene, `${car.id}_Glass`, car));
    this.lamps = TRAFFIC_CARS.map((_, i) => [3, 4].flatMap((slot) => [1, -1].map((side) => lampAt(bodies[i * 2]!, slot, side as 1 | -1))));
    this.corners = this.lamps.map((lamps, i) => lamps.map((l) => l && new Vector3(Math.sign(l.x) * TRAFFIC_CARS[i]!.width * 0.44, l.y, l.z)));
    this.bodies = batchOf("traffic-bodies", bodies, capacity, carMaterial(this.state));
    this.bodies.mesh.castShadow = options.castShadow;
    this.bodies.mesh.receiveShadow = true;
    const glass = new MeshStandardMaterial({ name: "CA_Traffic_Glass", color: "#141a20", roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false, side: DoubleSide });
    this.windows = batchOf("traffic-windows", windows, capacity, glass);
    for (const g of [...bodies, ...windows]) g.dispose();
    this.shapes = Array.from({ length: capacity }, () => -1);
    this.lights = new CarLights(capacity);
    this.shadows = new InstancedMesh(createContactShadowGeometry(), new MeshBasicMaterial({ color: "#05070d", vertexColors: true, transparent: true, depthWrite: false, opacity: options.contactOpacity }), capacity);
    this.shadows.name = "traffic-contact";
    this.shadows.frustumCulled = false;
    this.objects = [this.bodies.mesh, this.windows.mesh, this.shadows, this.lights.points, this.lights.beams];
  }

  update(cars: readonly CarView[], night: number): void {
    const { bodies, windows, shadows, lights, matrix } = this;
    lights.setNight(night);
    for (let i = 0; i < this.capacity; i += 1) {
      const car = cars[i];
      bodies.mesh.setVisibleAt(i, car !== undefined);
      windows.mesh.setVisibleAt(i, car?.near ?? false);
      if (!car) {
        matrix.makeScale(0, 0, 0);
        shadows.setMatrixAt(i, matrix);
        lights.beams.setMatrixAt(i, matrix);
        for (let k = 0; k < GLOWS; k += 1) lights.glowAt(i * GLOWS + k, 0, 0, 0, 0, 0, 0, 0);
        continue;
      }
      const shape = car.model * 2 + (car.near ? 0 : 1);
      if (shape !== this.shapes[i]) {
        this.shapes[i] = shape;
        bodies.mesh.setGeometryIdAt(i, bodies.ids[shape]!);
        windows.mesh.setGeometryIdAt(i, windows.ids[car.model]!);
      }
      this.position.set(car.x, car.y, car.z);
      this.rotation.setFromAxisAngle(Y, car.yaw).multiply(this.slope.setFromAxisAngle(X, car.pitch));
      matrix.compose(this.position, this.rotation, ONE);
      bodies.mesh.setMatrixAt(i, matrix);
      windows.mesh.setMatrixAt(i, matrix);
      const paint = this.paints[car.paint]!;
      this.values.set([car.roll, car.steer, car.brake, car.head, paint.r, paint.g, paint.b, 0, car.left, car.right, 0, 0], i * TEXELS * 4);
      this.light(i, car);
      const { length, width } = TRAFFIC_CARS[car.model]!;
      const size = CONTACT_SHADOW_RADIUS * 2;
      matrix.scale(this.spot.set((width * 1.25) / size, 1, (length * 1.12) / size));
      matrix.elements[13]! += 0.03;
      shadows.setMatrixAt(i, matrix);
    }
    this.state.needsUpdate = true;
    shadows.instanceMatrix.needsUpdate = true;
    lights.flush();
  }

  private light(index: number, car: CarView): void {
    const { lights, matrix, spot } = this;
    const shape = TRAFFIC_CARS[car.model]!;
    const front = shape.wheelbase / 2 + shape.overhang;
    const lamps = this.lamps[car.model]!;
    const glow = (k: number, r: number, g: number, b: number, strength: number, size: number, from: Vector3 | null) => {
      if (!from || strength < 0.01) {
        lights.glowAt(index * GLOWS + k, 0, 0, 0, 0, 0, 0, 0);
        return;
      }
      spot.copy(from).applyMatrix4(matrix);
      lights.glowAt(index * GLOWS + k, spot.x, spot.y, spot.z, r * strength, g * strength, b * strength, size);
    };
    glow(0, 0.92, 0.95, 1, car.head * 0.8, 0.8, lamps[0]!);
    glow(1, 0.92, 0.95, 1, car.head * 0.8, 0.8, lamps[1]!);
    const tail = car.head * 0.3 + car.brake * 0.65;
    glow(2, 1, 0.1, 0.05, tail, 0.55, lamps[2]!);
    glow(3, 1, 0.1, 0.05, tail, 0.55, lamps[3]!);
    // Turn signals: every car's own lenses glow; the halo sits at the corner of the front or rear lamp.
    const side = car.left > car.right ? 0 : 1;
    const blink = Math.max(car.left, car.right);
    glow(4, 1, 0.45, 0.05, blink * 0.8, 0.3, this.corners[car.model]![side]!);
    glow(5, 1, 0.45, 0.05, blink * 0.8, 0.3, this.corners[car.model]![2 + side]!);
    lights.beams.setMatrixAt(index, car.head > 0.1 ? this.beamAt(front) : HIDDEN);
  }

  private readonly ahead = new Matrix4();
  private beamAt(front: number): Matrix4 {
    return this.ahead.makeTranslation(0, 0, front).premultiply(this.matrix);
  }

  dispose(): void {
    for (const { mesh } of [this.bodies, this.windows]) {
      mesh.removeFromParent();
      (mesh.material as Material).dispose();
      mesh.dispose();
    }
    this.state.dispose();
    this.lights.dispose();
    this.shadows.removeFromParent();
    this.shadows.geometry.dispose();
    (this.shadows.material as Material).dispose();
    this.shadows.dispose();
  }
}
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

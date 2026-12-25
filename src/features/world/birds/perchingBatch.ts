import { Color, DynamicDrawUsage, Euler, InstancedBufferAttribute, InstancedMesh, BufferAttribute, Matrix4, Mesh, MeshDepthMaterial, Quaternion, RGBADepthPacking, Vector3, type BufferGeometry, type Material, type MeshStandardMaterial, type Object3D, type WebGLProgramParametersWithUniforms } from "three";
import { climateUniforms } from "@/three/materials/climateMaterial";
import { readPiece } from "../climate/seasonal/seasonBatch";
import { SPECIES, type PerchingBird, type Species } from "./perching";

/** Joints of the two models of a species, metres (perching-birds.glb): y up, z forwards. */
interface Rig {
  /** Standing: where the neck bends, where it is stiff again, and the hip. */
  neck: { y: number; z: number; soft: number };
  hip: { y: number; z: number };
  /** Flying: half-width of the body, length of the inner wing, and what brings the wings level. */
  shoulder: number;
  elbow: number;
  level: number;
  beat: number;
  /** Height of the body above the feet. */
  up: number;
  /** How deep it lies in the water. */
  draught: number;
}
export const RIGS: Record<Species, Rig> = {
  crow: { neck: { y: 0.4, z: 0.05, soft: 0.09 }, hip: { y: 0.15, z: -0.02 }, shoulder: 0.09, elbow: 0.2, level: 0.12, beat: 0.75, up: 0.27, draught: 0 },
  pigeon: { neck: { y: 0.27, z: 0.05, soft: 0.08 }, hip: { y: 0.08, z: -0.02 }, shoulder: 0.055, elbow: 0.15, level: 0.05, beat: 0.95, up: 0.18, draught: 0 },
  gull: { neck: { y: 0.33, z: 0.08, soft: 0.08 }, hip: { y: 0.17, z: -0.02 }, shoulder: 0.07, elbow: 0.17, level: -0.38, beat: 0.6, up: 0.24, draught: 0.19 },
};

const STANDING = /* glsl */ `
attribute vec4 pose; // head turn, dip, step, how much it steps
attribute vec2 joint; // share of the neck; leg: -1 left, 1 right
uniform vec4 uNeckHip;
vec3 birdPose( vec3 v, float isPoint ) {
  vec3 neck = vec3( 0.0, uNeckHip.x, uNeckHip.y ) * isPoint;
  vec3 hip = vec3( 0.0, uNeckHip.z, uNeckHip.w ) * isPoint;
  float leg = abs( joint.y );
  float a = pose.x * joint.x;
  vec3 p = v - neck;
  p.xz = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * p.xz;
  a = pose.y * 1.0 * joint.x;
  p.yz = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * p.yz;
  // The head stays behind and catches up, as with every bird that walks.
  p.z += sin( pose.z * 12.566 ) * 0.022 * pose.w * joint.x * isPoint;
  p += neck - hip;
  a = pose.y * 1.2 * ( 1.0 - leg ) + sin( pose.z * 6.283 + joint.y * 1.5708 ) * 0.55 * pose.w * leg;
  p.yz = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * p.yz;
  return p + hip;
}`;

const FLYING = /* glsl */ `
attribute vec4 pose; // angle of the inner and of the outer wing, how far they are folded
uniform vec4 uWing; // shoulder, elbow
vec3 birdPose( vec3 v, float isPoint ) {
  float side = position.x < 0.0 ? -1.0 : 1.0;
  float out0 = max( 0.0, abs( position.x ) - uWing.x );
  float a = out0 > uWing.y ? pose.y : pose.x;
  if ( isPoint < 0.5 ) {
    a *= side * step( 0.001, out0 );
    return vec3( v.x * cos( a ) - v.y * sin( a ), v.x * sin( a ) + v.y * cos( a ), v.z );
  }
  float shut = 1.0 - 0.86 * pose.z;
  float inner = min( out0, uWing.y ) * shut;
  float outer = max( 0.0, out0 - uWing.y ) * shut;
  v.x = side * ( min( abs( position.x ), uWing.x ) + inner * cos( pose.x ) + outer * cos( pose.y ) );
  v.y += inner * sin( pose.x ) + outer * sin( pose.y );
  v.z -= pose.z * out0 * 0.55;
  return v;
}`;

function patch(material: Material, code: string, uniforms: Record<string, { value: unknown }>, key: string): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${code}`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = birdPose( objectNormal, 0.0 );")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = birdPose( transformed, 1.0 );");
  };
  material.customProgramCacheKey = () => key;
}

const smooth = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Says which corner belongs to the neck and which to a leg. */
export function jointsOf(positions: BufferAttribute, { neck, hip }: Rig): Float32Array {
  const joints = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i += 1) {
    const [x, y, z] = [positions.getX(i), positions.getY(i), positions.getZ(i)];
    // Slanted: the back of the body is as high as the breast but does not turn with the head.
    joints[i * 2] = smooth(-neck.soft, neck.soft, y - neck.y + (z - neck.z) * 0.6);
    joints[i * 2 + 1] = y < hip.y && z > -0.13 ? Math.sign(x) : 0;
  }
  return joints;
}

/** One model of one species, drawn for all birds that need it now in one call. */
class Flight {
  readonly mesh: InstancedMesh;
  private readonly geometry: BufferGeometry;
  private readonly poses: InstancedBufferAttribute;
  private readonly depth: MeshDepthMaterial;
  private count = 0;

  constructor(scene: Object3D, piece: string, count: number, private readonly material: MeshStandardMaterial, rig: Rig, standing: boolean, shadows: boolean) {
    this.geometry = readPiece(scene, piece);
    this.poses = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
    this.geometry.setAttribute("pose", this.poses);
    if (standing) this.geometry.setAttribute("joint", new BufferAttribute(jointsOf(this.geometry.attributes.position as BufferAttribute, rig), 2));
    const uniforms: Record<string, { value: unknown }> = standing ? { uNeckHip: { value: [rig.neck.y, rig.neck.z, rig.hip.y, rig.hip.z] } } : { uWing: { value: [rig.shoulder, rig.elbow, 0, 0] } };
    const code = standing ? STANDING : FLYING;
    const key = standing ? "bird-standing" : "bird-flying";
    patch(material, code, uniforms, key);
    this.depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    patch(this.depth, code, uniforms, `${key}-depth`);
    this.mesh = new InstancedMesh(this.geometry, material, count);
    this.mesh.name = `bird-${piece}`;
    this.mesh.customDepthMaterial = this.depth;
    this.mesh.castShadow = shadows;
    // They are all over the place: bounds that follow them would cost more than they save.
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.setColorAt(0, new Color(1, 1, 1));
  }

  begin(): void {
    this.count = 0;
  }
  put(matrix: Matrix4, tint: Color, a: number, b: number, c: number, d: number): void {
    this.mesh.setMatrixAt(this.count, matrix);
    this.mesh.setColorAt(this.count, tint);
    this.poses.setXYZW(this.count, a, b, c, d);
    this.count += 1;
  }
  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.poses.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.geometry.dispose();
    this.material.dispose();
    this.depth.dispose();
  }
}

const NAMES: Record<Species, string> = { pigeon: "Pigeon", crow: "Crow", gull: "Gull" };

/** How far the wind has bent a tree at one of its perches: the same sum as SWAY in climateMaterial.ts. */
export function swayAt(bends: number, x: number, y: number, z: number, into: { x: number; z: number }): void {
  into.x = 0;
  into.z = 0;
  const { uWind, uWindTime } = climateUniforms;
  const blow = Math.min(uWind.value.length(), 14);
  if (bends <= 0 || blow <= 0.05) return;
  const time = uWindTime.value;
  const gust = 0.6 + 0.4 * Math.sin(time * 0.9 + x * 0.11 + z * 0.07);
  const flutter = Math.sin(time * (2.2 + blow * 0.25) + x * 1.7 + y * 1.3 + z * 2.1);
  const lean = smooth(0.2, 5, bends) * (0.016 * gust + 0.007 * flutter);
  into.x = uWind.value.x * lean;
  into.z = uWind.value.y * lean;
}

/** Draws the birds that land. Each is either on its feet or on its wings; in between the wings open and fold. */
export class PerchingBatch {
  readonly meshes: readonly InstancedMesh[];
  private readonly parts: Record<Species, { standing: Flight; flying: Flight }>;
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly angles = new Euler(0, 0, 0, "YXZ");
  private readonly scale = new Vector3();
  private readonly tint = new Color();
  private readonly lean = { x: 0, z: 0 };

  constructor(scene: Object3D, count: number, private readonly reach: number, shadows: boolean) {
    const source = scene.getObjectByProperty("isMesh", true);
    if (!(source instanceof Mesh)) throw new Error("The file has no birds");
    const part = (species: Species, standing: boolean) =>
      new Flight(scene, `${NAMES[species]}_${standing ? "Stand" : "Fly"}`, count, (source.material as MeshStandardMaterial).clone(), RIGS[species], standing, shadows);
    const both = (species: Species) => ({ standing: part(species, true), flying: part(species, false) });
    this.parts = { pigeon: both("pigeon"), crow: both("crow"), gull: both("gull") };
    this.meshes = SPECIES.flatMap((s) => [this.parts[s].standing.mesh, this.parts[s].flying.mesh]);
  }

  update(birds: readonly PerchingBird[], camera: Vector3): void {
    for (const s of SPECIES) {
      this.parts[s].standing.begin();
      this.parts[s].flying.begin();
    }
    for (const bird of birds) {
      const [dx, dz] = [bird.x - camera.x, bird.z - camera.z];
      if (dx * dx + dz * dz > this.reach * this.reach) continue;
      const rig = RIGS[bird.species];
      const { standing, flying } = this.parts[bird.species];
      const open = bird.spread > 0.4;
      if (bird.at) swayAt(bird.at.bends, bird.x, bird.y, bird.z, this.lean);
      else this.lean.x = this.lean.z = 0;
      const afloat = (bird.at ?? bird.goal)?.kind === "water";
      const sunk = bird.at && afloat ? rig.draught + 0.012 * Math.sin(bird.age * 1.6) : 0;
      this.position.set(bird.x + this.lean.x, bird.y - sunk + (open ? rig.up : 0), bird.z + this.lean.z);
      this.angles.set(open ? -bird.pitch : 0, bird.heading, open ? -bird.bank : 0);
      // Each a little larger or smaller than the next.
      this.scale.setScalar(0.9 + 0.2 * ((bird.tint - 0.8) / 0.4));
      this.matrix.compose(this.position, this.rotation.setFromEuler(this.angles), this.scale);
      this.tint.setScalar(bird.tint);
      if (open) {
        const turn = bird.flapPhase * Math.PI * 2;
        const glide = 0.08 * (1 - bird.flapEffort);
        const beat = rig.beat * bird.flapEffort;
        flying.put(this.matrix, this.tint, rig.level + glide + beat * Math.sin(turn), rig.level + glide * 0.4 + beat * 1.35 * Math.sin(turn - 0.75), 1 - bird.spread, 0);
      } else standing.put(this.matrix, this.tint, bird.headTurn, bird.dip, bird.stride, bird.striding);
    }
    for (const s of SPECIES) {
      this.parts[s].standing.end();
      this.parts[s].flying.end();
    }
  }

  dispose(): void {
    for (const s of SPECIES) {
      this.parts[s].standing.dispose();
      this.parts[s].flying.dispose();
    }
  }
}

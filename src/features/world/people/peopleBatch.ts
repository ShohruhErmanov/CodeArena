import {
  BatchedMesh, BufferAttribute, BufferGeometry, Color, DataTexture, FloatType, InstancedMesh, Matrix4, MeshBasicMaterial, NearestFilter, Quaternion, RGBAFormat, SkinnedMesh,
  Vector3, type AnimationClip, type MeshStandardMaterial, type Object3D,
} from "three";
import { createContactShadowGeometry } from "../../character/visual/contactShadow";
import { MODELS, RUN_PHASE, runShare, type Look } from "./look";
import type { Person } from "./person";
import { reactionPose, type Alert } from "./reactions";
import type { SeatedAct, SeatHeights } from "./seated";
import { createPersonMaterials, STATE_TEXELS, type PersonMaterials } from "./personMaterial";
import { bakePoses, poseRow, type Poses } from "./poses";

/** What is drawn of a person. */
export interface Figure extends Pick<Person, "look" | "x" | "z" | "heading" | "gait" | "moving" | "idle" | "gesture" | "gestureTime" | "gestureWeight" | "opacity"> {
  /** On a chair: `true` needs `seated` in the options, a clip that is blended over "Sit" needs `seats`. */
  seated?: boolean | SeatedAct;
  /** For those who run, stumble and fall; needs `moves` in the options. */
  pace?: number;
  alert?: Pick<Alert, "reaction">;
  /** Height of the feet, for somebody who does not stand on the ground (in a car). */
  y?: number;
}

export interface PeopleBatchOptions {
  castShadow: boolean;
  /** Up to this many metres from the camera people are drawn in detail. */
  detailReach: number;
  /** Darkness of the soft shadow under the feet, 0 to 1. */
  contactOpacity: number;
  /** Height of what is drawn under a point. */
  groundAt: (x: number, z: number) => number;
  /** Prepares the clips for running and for being pushed. */
  moves?: boolean;
  /** Prepares the seated pose too, for people at desks. */
  seated?: boolean;
  /** Adjusts the material before it is first drawn. */
  prepareMaterial?: (material: MeshStandardMaterial) => void;
  /** Heights of the chairs and desks people sit at. */
  seats?: SeatHeights;
}

/** Whoever is near the limit keeps the model they have, so nobody flickers between the two. */
const HOLD = 2;
/** How fast feet follow a kerb, per second. */
const STEP_RATE = 14;
const CONTACT_LIFT = 0.025;
const UP = new Vector3(0, 1, 0);

/** One character as plain floats, with the two joints of each vertex and their weights in one attribute. */
function readModel(scene: Object3D, name: string): BufferGeometry {
  const mesh = scene.getObjectByName(name);
  if (!(mesh instanceof SkinnedMesh)) throw new Error(`The people model has no ${name}`);
  const { position, color, skinIndex, skinWeight } = mesh.geometry.attributes;
  if (!position || !color || !skinIndex || !skinWeight || !mesh.geometry.index) throw new Error(`${name} is incomplete`);
  const { count } = position;
  const points = new Float32Array(count * 3);
  const tones = new Float32Array(count * 4);
  const joints = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    points.set([position.getX(i), position.getY(i), position.getZ(i)], i * 3);
    // The colour slot travels in the alpha value (scripts/assets/build-people.mjs).
    tones.set([color.getX(i), color.getY(i), color.getZ(i), Math.round(color.getW(i) * 255)], i * 4);
    const total = skinWeight.getX(i) + skinWeight.getY(i);
    joints.set([skinIndex.getX(i), skinIndex.getY(i), skinWeight.getX(i) / total, skinWeight.getY(i) / total], i * 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("tone", new BufferAttribute(tones, 4));
  geometry.setAttribute("joints", new BufferAttribute(joints, 4));
  geometry.setIndex(Array.from(mesh.geometry.index.array));
  return geometry;
}

/**
 * Draws the whole crowd in one draw call (one more for its shadows, one for the soft spots under the feet), each person
 * with a body, colours and a pose of their own. The loaded file is only read, so it can be released on its own.
 */
export class PeopleBatch {
  readonly mesh: BatchedMesh;
  readonly contact: InstancedMesh;
  private readonly poses: Poses;
  private readonly state: DataTexture;
  private readonly values: Float32Array;
  private readonly materials: PersonMaterials;
  private readonly models: { near: number; far: number }[];
  private readonly detailed: boolean[];
  private readonly heights: number[];
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();

  constructor(scene: Object3D, animations: readonly AnimationClip[], people: readonly Figure[], private readonly options: PeopleBatchOptions) {
    this.poses = bakePoses(scene, animations, options.seats ?? options.seated, options.moves);
    this.values = new Float32Array(people.length * STATE_TEXELS * 4);
    this.state = new DataTexture(this.values, STATE_TEXELS, people.length, RGBAFormat, FloatType);
    this.state.minFilter = this.state.magFilter = NearestFilter;
    this.materials = createPersonMaterials(this.poses.texture, this.state);
    options.prepareMaterial?.(this.materials.surface);

    const geometries = MODELS.map(({ model }) => ({ model, near: readModel(scene, model), far: readModel(scene, `${model}_Far`) }));
    const all = geometries.flatMap(({ near, far }) => [near, far]);
    const total = (count: (g: BufferGeometry) => number) => all.reduce((sum, g) => sum + count(g), 0);
    this.mesh = new BatchedMesh(people.length, total((g) => g.attributes.position!.count), total((g) => g.index!.count), this.materials.surface);
    this.mesh.name = "city-people";
    this.mesh.sortObjects = false;
    // Every person is culled alone; bounds around all of them would have to follow them.
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = options.castShadow;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = this.materials.depth;
    const ids = new Map(geometries.map(({ model, near, far }) => [model, { near: this.mesh.addGeometry(near), far: this.mesh.addGeometry(far) }]));
    all.forEach((geometry) => geometry.dispose());

    this.contact = new InstancedMesh(
      createContactShadowGeometry(),
      new MeshBasicMaterial({ color: "#05070d", vertexColors: true, transparent: true, depthWrite: false, opacity: options.contactOpacity }),
      people.length,
    );
    this.contact.name = "city-people-contact";
    this.contact.frustumCulled = false;

    this.models = people.map((p) => ids.get(p.look.model)!);
    this.detailed = people.map(() => false);
    this.heights = people.map((p) => options.groundAt(p.x, p.z));
    people.forEach((p, i) => {
      this.mesh.addInstance(this.models[i]!.far);
      this.writeColours(i, p.look);
    });
  }

  private writeColours(index: number, look: Look): void {
    const color = new Color();
    const { skin, hair, top, bottom, hat, arms = skin, legs = skin } = look;
    [skin, hair, top, bottom, hat, arms, legs].forEach((value, slot) => {
      const at = (index * STATE_TEXELS + slot + 1) * 4;
      color.set(value ?? skin).toArray(this.values, at);
      this.values[at + 3] = value ? 1 : 0;
    });
  }

  update(people: readonly Figure[], camera: Vector3, delta: number): void {
    const { groundAt, detailReach } = this.options;
    people.forEach((p, i) => {
      const visible = p.opacity > 0.01;
      this.mesh.setVisibleAt(i, visible);
      this.scale.setScalar(visible ? p.look.scale : 0);
      if (!visible) {
        this.heights[i] = NaN;
        this.contact.setMatrixAt(i, this.matrix.makeScale(0, 0, 0));
        return;
      }
      const ground = p.y ?? groundAt(p.x, p.z);
      const last = p.y ?? this.heights[i]!;
      const height = Number.isNaN(last) ? ground : last + (ground - last) * Math.min(1, delta * STEP_RATE);
      this.heights[i] = height;
      this.position.set(p.x, height, p.z);
      const reach = detailReach + (this.detailed[i] ? HOLD : 0);
      const near = this.position.distanceToSquared(camera) < reach * reach;
      if (near !== this.detailed[i]) {
        this.detailed[i] = near;
        this.mesh.setGeometryIdAt(i, near ? this.models[i]!.near : this.models[i]!.far);
      }
      this.mesh.setMatrixAt(i, this.matrix.compose(this.position, this.rotation.setFromAxisAngle(UP, p.heading), this.scale));
      this.position.setY(ground + CONTACT_LIFT);
      this.contact.setMatrixAt(i, this.matrix.compose(this.position, this.rotation, this.scale.multiplyScalar(p.opacity)));
      this.writePose(i, p);
    });
    this.contact.instanceMatrix.needsUpdate = true;
    this.state.needsUpdate = true;
  }

  private writePose(index: number, p: Figure): void {
    const clips = this.poses.clips[p.look.rig];
    if (typeof p.seated === "object" && clips.Sit) {
      const act = clips[p.seated.clip] ?? clips.Sit;
      this.writeRows(index, poseRow(clips.Sit, (p.idle / clips.Sit.duration) % 1), poseRow(act, (p.idle / act.duration) % 1), p.seated.share, p.opacity);
      return;
    }
    const running = clips.Run && !p.seated ? runShare(p.pace ?? 0) : 0;
    const reaction = p.alert?.reaction;
    const move = reaction && clips[reaction.move];
    if (reaction && move) {
      const { at, share } = reactionPose(reaction, p.look.rig);
      const under = running > 0.5 ? poseRow(clips.Run!, (p.gait + RUN_PHASE) % 1) : p.moving > 0.5 ? poseRow(clips.Walk, p.gait) : poseRow(clips.Idle, (p.idle / clips.Idle.duration) % 1);
      this.writeRows(index, under, poseRow(move, at), share, p.opacity);
      return;
    }
    if (running > 0) {
      this.writeRows(index, poseRow(clips.Walk, p.gait), poseRow(clips.Run!, (p.gait + RUN_PHASE) % 1), running, p.opacity);
      return;
    }
    const rest = (p.seated && clips.Sit) || clips.Idle;
    const standing = poseRow(rest, (p.idle / rest.duration) % 1);
    const gesturing = p.gesture !== null && p.gestureWeight > 0;
    const other = gesturing ? poseRow(clips[p.gesture!], p.gestureTime / clips[p.gesture!].duration) : poseRow(clips.Walk, p.gait);
    this.writeRows(index, standing, other, gesturing ? p.gestureWeight : p.moving, p.opacity);
  }

  private writeRows(index: number, rowA: number, rowB: number, share: number, opacity: number): void {
    this.values.set([rowA, rowB, share * share * (3 - 2 * share), opacity], index * STATE_TEXELS * 4);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.contact.removeFromParent();
    this.contact.geometry.dispose();
    (this.contact.material as MeshBasicMaterial).dispose();
    this.contact.dispose();
    this.materials.surface.dispose();
    this.materials.depth.dispose();
    this.poses.texture.dispose();
    this.state.dispose();
  }
}

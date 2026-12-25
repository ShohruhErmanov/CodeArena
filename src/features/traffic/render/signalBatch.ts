import {
  AdditiveBlending, BatchedMesh, BufferAttribute, BufferGeometry, CanvasTexture, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion,
  ShaderMaterial, SRGBColorSpace, Vector3, type Material, type Object3D,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { applyClimate } from "@/three/materials/climateMaterial";
import model from "../config/signalModel.json";
import { flashOn, lensesOf } from "../signals/controller";
import type { SignalPost } from "../signals/placement";
import type { SignalSystem } from "../signals/signals";

const UP = new Vector3(0, 1, 0);
const COLORS = { red: new Color("#ff2a18"), yellow: new Color("#ffb01c"), green: new Color("#22f08a"), off: new Color("#000000") };
/** What an unlit lens still shows of its colour. */
const DIM = 0.07;
/** Countdown numbers are read from the pavement on the other side, not from afar. */
const COUNT_REACH = 34;

/** All parts of one piece in one geometry; the flat materials become vertex colours. */
function readPiece(scene: Object3D, name: string): BufferGeometry {
  const node = scene.getObjectByName(name);
  if (!node) throw new Error(`The traffic lights have no ${name}`);
  scene.updateMatrixWorld(true);
  const parts: BufferGeometry[] = [];
  node.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const source = o.geometry as BufferGeometry;
    const { position, normal } = source.attributes;
    const part = new BufferGeometry();
    const [points, normals, colours] = [new Float32Array(position!.count * 3), new Float32Array(position!.count * 3), new Float32Array(position!.count * 3)];
    const p = new Vector3();
    const { color } = o.material as MeshStandardMaterial;
    for (let i = 0; i < position!.count; i += 1) {
      p.fromBufferAttribute(position!, i).applyMatrix4(o.matrixWorld).toArray(points, i * 3);
      p.fromBufferAttribute(normal!, i).normalize().toArray(normals, i * 3);
      color.toArray(colours, i * 3);
    }
    part.setAttribute("position", new BufferAttribute(points, 3));
    part.setAttribute("normal", new BufferAttribute(normals, 3));
    part.setAttribute("color", new BufferAttribute(colours, 3));
    part.setIndex(Array.from(source.index!.array));
    parts.push(part);
  });
  const merged = mergeGeometries(parts);
  if (!merged) throw new Error(`${name} cannot be merged`);
  parts.forEach((p) => p.dispose());
  return merged;
}

type Colour = "red" | "yellow" | "green";
interface Lens {
  post: SignalPost;
  colour: Colour;
}

/** Numbers 0 to 99 in one picture, ten by ten. */
function numbers(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 640;
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = "#ffffff";
    pen.font = "bold 46px ui-monospace, Consolas, monospace";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    for (let n = 0; n < 100; n += 1) pen.fillText(String(n), (n % 10) * 64 + 32, Math.floor(n / 10) * 64 + 34);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function countMaterial(map: CanvasTexture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uNumbers: { value: map } },
    vertexShader: /* glsl */ `
      attribute vec4 shown;
      varying vec2 vPlace;
      varying vec3 vShown;
      void main() {
        float n = shown.a;
        vPlace = vec2( ( mod( n, 10.0 ) + uv.x ) / 10.0, 1.0 - ( floor( n / 10.0 ) + 1.0 - uv.y ) / 10.0 );
        vShown = shown.rgb;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uNumbers;
      varying vec2 vPlace;
      varying vec3 vShown;
      void main() {
        gl_FragColor = vec4( vShown * texture2D( uNumbers, vPlace ).a, 1.0 );
        #include <colorspace_fragment>
      }`,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
}

/** Posts, lenses and numbers of every traffic light. What burns is read from the controllers and from nothing else. */
export class SignalBatch {
  readonly objects: readonly Object3D[];
  private readonly posts: BatchedMesh;
  private readonly lenses: { mesh: InstancedMesh; of: Lens[] }[];
  private readonly counts: { mesh: InstancedMesh; shown: InstancedBufferAttribute; of: SignalPost[]; map: CanvasTexture };
  private readonly seenFrom = new Vector3(Infinity, 0, 0);
  private readonly matrix = new Matrix4();
  private last = "";

  constructor(
    scene: Object3D,
    private readonly all: readonly SignalPost[],
    private readonly signals: SignalSystem,
    private readonly heightAt: (x: number, z: number) => number,
    private readonly reach: number,
    castShadow: boolean,
  ) {
    const names = [...new Set(all.map((p) => p.piece))];
    const pieces = names.map((n) => readPiece(scene, n));
    const total = (count: (g: BufferGeometry) => number) => pieces.reduce((sum, g) => sum + count(g), 0);
    const paint = applyClimate(new MeshStandardMaterial({ name: "CA_Signals", vertexColors: true, roughness: 0.6, metalness: 0.1 }));
    this.posts = new BatchedMesh(all.length, total((g) => g.attributes.position!.count), total((g) => g.index!.count), paint);
    this.posts.name = "traffic-signals";
    this.posts.frustumCulled = false;
    this.posts.castShadow = castShadow;
    this.posts.receiveShadow = true;
    const ids = pieces.map((g) => this.posts.addGeometry(g));
    pieces.forEach((g) => g.dispose());
    const places = all.map((p) => this.placeOf(p));
    all.forEach((p, i) => this.posts.setMatrixAt(this.posts.addInstance(ids[names.indexOf(p.piece)]!), places[i]!));

    const lens = (name: string, of: Lens[]) => {
      const geometry = readPiece(scene, name);
      geometry.deleteAttribute("color");
      const mesh = new InstancedMesh(geometry, new MeshBasicMaterial({ toneMapped: false }), of.length);
      mesh.name = `traffic-lens-${name.toLowerCase()}`;
      mesh.frustumCulled = false;
      of.forEach(({ post, colour }, i) => {
        const at = post.crossing ? model.walk : post.piece === "Signal_Mast" ? model.mast : model.post;
        const y = (at as Record<string, number>)[colour]!;
        mesh.setMatrixAt(i, this.matrix.makeTranslation(at.x, y, at.z).premultiply(places[all.indexOf(post)]!));
        mesh.setColorAt(i, COLORS.off);
      });
      return { mesh, of };
    };
    const driving = all.filter((p) => p.arm);
    const walking = all.filter((p) => p.crossing);
    this.lenses = [
      lens("Lens", driving.flatMap((post) => (["red", "yellow", "green"] as const).map((colour) => ({ post, colour })))),
      lens("Walk_Stand", walking.map((post) => ({ post, colour: "red" as const }))),
      lens("Walk_Go", walking.map((post) => ({ post, colour: "green" as const }))),
    ];
    const plane = new PlaneGeometry(0.2, 0.2);
    const shown = new InstancedBufferAttribute(new Float32Array(walking.length * 4), 4);
    plane.setAttribute("shown", shown);
    const map = numbers();
    const mesh = new InstancedMesh(plane, countMaterial(map), walking.length);
    mesh.name = "traffic-countdown";
    mesh.frustumCulled = false;
    walking.forEach((p, i) => mesh.setMatrixAt(i, this.matrix.makeTranslation(model.walk.x, model.walk.count, model.walk.z + 0.012).premultiply(places[all.indexOf(p)]!)));
    this.counts = { mesh, shown, of: walking, map };
    this.objects = [this.posts, ...this.lenses.map((l) => l.mesh), mesh];
  }

  private placeOf(p: SignalPost): Matrix4 {
    return new Matrix4().compose(new Vector3(p.x, this.heightAt(p.x, p.z), p.z), new Quaternion().setFromAxisAngle(UP, p.yaw), new Vector3(1, 1, 1));
  }

  /** True when something has changed that needs a new picture. */
  update(camera: Vector3): boolean {
    let changed = false;
    if (this.seenFrom.distanceToSquared(camera) > 16) {
      this.seenFrom.copy(camera);
      this.all.forEach((p, i) => this.posts.setVisibleAt(i, Math.hypot(p.x - camera.x, p.z - camera.z) < this.reach));
      changed = true;
    }
    const state = [...this.signals.controllers.values()].map((c) => `${c.mode[0]}${c.active}${c.stage}${flashOn(c.clock) ? 1 : 0}${Math.floor(c.elapsed)}`).join();
    if (state === this.last && !changed) return false;
    this.last = state;
    const lit = new Color();
    for (const { mesh, of } of this.lenses) {
      of.forEach(({ post, colour }, i) => {
        const on = post.crossing ? this.walks(post, colour) : this.burns(post.arm!, colour);
        mesh.setColorAt(i, on ? lit.copy(COLORS[colour]) : lit.copy(COLORS[colour]).multiplyScalar(DIM));
      });
      mesh.instanceColor!.needsUpdate = true;
    }
    const { shown, of, mesh } = this.counts;
    of.forEach((p, i) => {
      const walk = Math.hypot(p.x - camera.x, p.z - camera.z) < COUNT_REACH ? this.signals.walkAt(p.crossing!) : null;
      if (!walk || walk.seconds === null || walk.seconds > 99) shown.setXYZW(i, 0, 0, 0, 0);
      else {
        const c = walk.light === "RED" ? COLORS.red : COLORS.green;
        shown.setXYZW(i, c.r, c.g, c.b, walk.seconds);
      }
    });
    shown.needsUpdate = true;
    mesh.visible = of.some((_, i) => shown.getX(i) + shown.getY(i) > 0);
    return true;
  }

  private burns(arm: string, colour: Colour): boolean {
    const { controller, group } = this.signals.controllerAt(arm)!;
    return lensesOf(controller.light(group), controller.clock)[colour];
  }

  private walks(post: SignalPost, colour: Colour): boolean {
    const { light } = this.signals.walkAt(post.crossing!)!;
    if (colour === "red") return light === "RED";
    return light === "GREEN" || (light === "GREEN_FLASHING" && flashOn(this.signals.controllerAt(post.crossing!.arm!)!.controller.clock));
  }

  dispose(): void {
    for (const mesh of [this.posts, ...this.lenses.map((l) => l.mesh), this.counts.mesh]) {
      mesh.removeFromParent();
      (mesh.material as Material).dispose();
      if (mesh instanceof InstancedMesh) mesh.geometry.dispose();
      mesh.dispose();
    }
    this.counts.map.dispose();
  }
}

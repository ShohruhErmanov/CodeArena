import {
  AdditiveBlending, BatchedMesh, BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, MeshStandardMaterial, Points, Quaternion, ShaderMaterial, Vector3, type Object3D,
} from "three";
import { applyClimate, climateUniforms } from "@/three/materials/climateMaterial";
import type { SeasonPiece } from "./layout";

/** Something that may stand somewhere: `piece` says what, right now. */
export interface SeasonItem {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: readonly [number, number, number];
  /** Drawn up to this far from the camera, metres. */
  reach: number;
  piece: () => SeasonPiece | null;
}

interface Placed {
  item: SeasonItem;
  shown: SeasonPiece | null;
  wanted: SeasonPiece | null;
  /** 0 to 1: pieces grow in and shrink away instead of popping. */
  size: number;
  near: boolean;
}

/** Seconds to grow or to shrink. */
const GROW = 1.6;
const UP = new Vector3(0, 1, 0);

/** A piece of a file whose vertex colours carry the night glow in their alpha: as `color` and `glow`. */
export function readPiece(scene: Object3D, name: string): BufferGeometry {
  const node = scene.getObjectByName(name);
  const mesh = node instanceof Mesh ? node : node?.getObjectByProperty("isMesh", true);
  if (!(mesh instanceof Mesh)) throw new Error(`missing piece ${name}`);
  const source = mesh.geometry as BufferGeometry;
  const { position, normal, color } = source.attributes;
  if (!position || !normal || !color || !source.index) throw new Error(`${name} is incomplete`);
  const { count } = position;
  const [points, normals, colors, glow] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count)];
  for (let i = 0; i < count; i += 1) {
    points.set([position.getX(i), position.getY(i), position.getZ(i)], i * 3);
    normals.set([normal.getX(i), normal.getY(i), normal.getZ(i)], i * 3);
    colors.set([color.getX(i), color.getY(i), color.getZ(i)], i * 3);
    glow[i] = color.getW(i);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setAttribute("glow", new BufferAttribute(glow, 1));
  geometry.setIndex(Array.from(source.index.array));
  // Meshopt leaves the sizes of a piece in its node.
  scene.updateMatrixWorld(true);
  return geometry.applyMatrix4(mesh.matrixWorld);
}

function createSeasonMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: "CA_Season", vertexColors: true, roughness: 0.85, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = climateUniforms.uGlow;
    shader.uniforms.uTwinkle = climateUniforms.uWindTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glow;\nvarying float vGlow;\nuniform float uTwinkle;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow * ( 0.78 + 0.22 * sin( uTwinkle * 2.1 + dot( floor( position * 14.0 ), vec3( 1.9, 2.7, 3.3 ) ) ) );");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;\nuniform float uGlow;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow * uGlow;");
  };
  material.customProgramCacheKey = () => "season";
  return applyClimate(material, { sways: true });
}

/** Middles and colours of the bulbs of a piece: glowing vertices that lie together. */
function bulbsOf(geometry: BufferGeometry, cell: number, least: number): { at: Vector3; color: Color }[] {
  const { position, color, glow } = geometry.attributes as Record<"position" | "color" | "glow", BufferAttribute>;
  const found = new Map<string, { at: Vector3; color: Color; count: number }>();
  for (let i = 0; i < position.count; i += 1) {
    if (glow.getX(i) < least) continue;
    const at = new Vector3().fromBufferAttribute(position, i);
    const key = at.clone().divideScalar(cell).round().toArray().join();
    const entry = found.get(key) ?? { at: new Vector3(), color: new Color(color.getX(i), color.getY(i), color.getZ(i)), count: 0 };
    entry.at.add(at);
    entry.count += 1;
    found.set(key, entry);
  }
  return [...found.values()].map(({ at, color: c, count }) => ({ at: at.divideScalar(count), color: c }));
}

/** Soft light around the bulbs. Additive points instead of real lights: any number of them costs one draw call. */
function createHalos(): Points<BufferGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    uniforms: { uGlow: climateUniforms.uGlow, uTwinkle: climateUniforms.uWindTime, uHeight: { value: 800 } },
    vertexShader: /* glsl */ `
      attribute vec3 tint;
      attribute float size;
      uniform float uTwinkle;
      uniform float uHeight;
      varying vec3 vTint;
      void main() {
        vec4 seen = viewMatrix * vec4( position, 1.0 );
        vTint = tint * ( 0.75 + 0.25 * sin( uTwinkle * 2.1 + dot( position, vec3( 3.1, 1.7, 2.3 ) ) ) ) * ( 1.0 - smoothstep( 35.0, 75.0, -seen.z ) );
        gl_PointSize = min( 90.0, size * uHeight * projectionMatrix[1][1] * 0.5 / max( 0.1, -seen.z ) );
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGlow;
      varying vec3 vTint;
      void main() {
        float d = length( gl_PointCoord - 0.5 ) * 2.0;
        float soft = pow( max( 0.0, 1.0 - d ), 2.2 );
        gl_FragColor = vec4( vTint * soft * max( 0.0, uGlow - 0.45 ) * 0.55, 1.0 );
        #include <colorspace_fragment>
      }`,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const points = new Points(new BufferGeometry(), material);
  points.name = "festive-halos";
  points.frustumCulled = false;
  points.visible = false;
  return points;
}

/** Everything the seasons put into the city, in one draw call. The loaded file is only read. */
export class SeasonBatch {
  readonly mesh: BatchedMesh;
  readonly halos = createHalos();
  private readonly geometries: Map<SeasonPiece, BufferGeometry>;
  private readonly ids: Map<SeasonPiece, number>;
  private readonly placed: Placed[];
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();
  private readonly seenFrom = new Vector3(Infinity, 0, 0);
  private changing = true;

  constructor(scene: Object3D, pieces: readonly SeasonPiece[], items: readonly SeasonItem[], castShadow: boolean) {
    this.geometries = new Map(pieces.map((name) => [name, readPiece(scene, name)]));
    const all = [...this.geometries.values()];
    const total = (count: (g: BufferGeometry) => number) => all.reduce((sum, g) => sum + count(g), 0);
    this.mesh = new BatchedMesh(items.length, total((g) => g.attributes.position!.count), total((g) => g.index!.count), createSeasonMaterial());
    this.mesh.name = "seasons";
    this.mesh.sortObjects = false;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = castShadow;
    this.mesh.receiveShadow = true;
    this.ids = new Map([...this.geometries].map(([name, geometry]) => [name, this.mesh.addGeometry(geometry)]));
    this.placed = items.map((item) => {
      this.mesh.setVisibleAt(this.mesh.addInstance(0), false);
      return { item, shown: null, wanted: null, size: 0, near: false };
    });
  }

  /** Asks every item again what it should be. `atOnce`: without growing, for the first look. */
  refresh(atOnce = false): void {
    this.placed.forEach((p, i) => {
      p.wanted = p.item.piece();
      if (!atOnce) return;
      p.shown = p.wanted;
      p.size = p.wanted ? 1 : 0;
      this.place(i, p);
    });
    this.changing = true;
    this.lightHalos();
  }

  /** Returns whether something is still growing. */
  update(camera: Vector3, delta: number): boolean {
    const moved = this.seenFrom.distanceToSquared(camera) > 9;
    if (!moved && !this.changing) return false;
    if (moved) this.seenFrom.copy(camera);
    this.changing = false;
    this.placed.forEach((p, i) => {
      const { item } = p;
      if (moved) p.near = (item.x - camera.x) ** 2 + (item.y - camera.y) ** 2 + (item.z - camera.z) ** 2 < item.reach ** 2;
      const settled = p.shown === p.wanted ? 1 : 0;
      if (p.shown !== p.wanted || (p.shown && p.size < 1)) {
        // Out of sight nobody sees it grow.
        p.size = p.near ? Math.min(1, Math.max(0, p.size + (settled ? 1 : -1) * (delta / GROW))) : settled;
        if (p.size === 0) p.shown = p.wanted;
        this.changing ||= p.shown !== p.wanted || (p.shown !== null && p.size < 1);
        this.place(i, p);
      }
      this.mesh.setVisibleAt(i, p.near && p.shown !== null && p.size > 0);
    });
    return this.changing;
  }

  private matrixOf({ x, y, z, yaw, scale }: SeasonItem, size: number): Matrix4 {
    const grown = Math.max(0.001, size * (2 - size));
    this.scale.set(...scale).multiplyScalar(grown);
    return this.matrix.compose(this.position.set(x, y, z), this.rotation.setFromAxisAngle(UP, yaw), this.scale);
  }

  private place(index: number, p: Placed): void {
    if (p.shown) this.mesh.setGeometryIdAt(index, this.ids.get(p.shown)!);
    this.mesh.setMatrixAt(index, this.matrixOf(p.item, p.size));
  }

  private lightHalos(): void {
    const lit = this.placed.filter((p) => p.wanted === "holiday-lights" || p.wanted === "christmas-tree");
    this.halos.visible = lit.length > 0;
    if (lit.length === 0 || this.halos.geometry.getAttribute("position")) return;
    const bulbs = {
      "holiday-lights": bulbsOf(this.geometries.get("holiday-lights")!, 0.06, 0.5),
      "christmas-tree": bulbsOf(this.geometries.get("christmas-tree")!, 0.14, 0.75),
    };
    const [points, tints, sizes]: [number[], number[], number[]] = [[], [], []];
    for (const { item, wanted } of lit) {
      const matrix = this.matrixOf(item, 1).clone();
      for (const { at, color } of bulbs[wanted as keyof typeof bulbs]) {
        points.push(...at.clone().applyMatrix4(matrix).toArray());
        tints.push(...color.toArray());
        sizes.push(wanted === "christmas-tree" ? 0.07 * item.scale[1] : 0.55);
      }
    }
    this.halos.geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
    this.halos.geometry.setAttribute("tint", new BufferAttribute(new Float32Array(tints), 3));
    this.halos.geometry.setAttribute("size", new BufferAttribute(new Float32Array(sizes), 1));
  }

  /** Height of the picture in pixels: points are sized on the screen. */
  setViewHeight(pixels: number): void {
    this.halos.material.uniforms.uHeight!.value = pixels;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    (this.mesh.material as MeshStandardMaterial).dispose();
    this.mesh.dispose();
    this.halos.removeFromParent();
    this.halos.geometry.dispose();
    this.halos.material.dispose();
    this.geometries.forEach((geometry) => geometry.dispose());
  }
}

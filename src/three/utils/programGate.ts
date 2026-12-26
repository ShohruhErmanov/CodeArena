import { BackSide, DoubleSide, FrontSide, Texture, WebGLRenderTarget, type BatchedMesh, type BufferGeometry, type Camera, type Material, type Mesh, type MeshDepthMaterial, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";

/** What three.js keeps for a compiled shader program (WebGLProgram in three.module.js). */
interface Program {
  isReady(): boolean;
  getUniforms(): unknown;
  usedTimes: number;
}

/** What three.js copies from an object's material to the shared depth material and what decides about its program. */
type DepthSetup = Pick<MeshDepthMaterial, "side" | "map" | "alphaMap" | "alphaTest">;

interface Entry {
  object: Object3D;
  material: Material;
  program: Program | null;
  ready: boolean;
  /** For the shadow map, with one of three's own depth materials. Those are shared: this is how this object had set it up. */
  shadow: DepthSetup | null;
  /** Left out of the picture because of this; false when it was only found by the search. */
  drawn: boolean;
}

/** Milliseconds per frame for reading the uniforms of programs that have just finished: a few at a time, not all at once. */
const ADMIT_BUDGET = 6;
/** How often the whole scene is searched for materials that have not been drawn yet, ms. */
const SWEEP = 400;
/** While programs compile, look again this often in case nothing else asks for a frame, ms. */
const POLL = 40;

/** The kinds of object that need a program of their own for the same material. */
function variantOf(object: Object3D, geometry: BufferGeometry, material: Material): number {
  const o = object as Object3D & {
    isInstancedMesh?: boolean;
    instanceColor?: unknown;
    isBatchedMesh?: boolean;
    _colorsTexture?: unknown;
    isSkinnedMesh?: boolean;
  };
  const { attributes, morphAttributes } = geometry;
  return (
    (o.isInstancedMesh ? 1 : 0) |
    (o.instanceColor ? 2 : 0) |
    (o.isBatchedMesh ? 4 : 0) |
    (o._colorsTexture ? 8 : 0) |
    (o.isSkinnedMesh ? 16 : 0) |
    (attributes.tangent ? 32 : 0) |
    (attributes.color?.itemSize === 4 ? 64 : 0) |
    (morphAttributes.position ? 128 : 0) |
    (material.side << 8) |
    // Since three.js 0.187 a geometry without normals has a program of its own.
    (attributes.normal ? 0 : 1024) |
    (morphAttributes.normal ? 2048 : 0)
  );
}
const SIDES = 3 << 8;

const depthVariantOf = ({ map, alphaMap, alphaTest }: DepthSetup) => (map ? 4096 : 0) | (alphaMap ? 8192 : 0) | (alphaTest > 0 ? 16384 : 0);

/** Pictures smaller than this are sent along with the first draw, pixels. */
const LARGE = 512 * 512;

/** The large pictures of a material that are not on the graphics card yet. Sending one of 2048 x 2048 takes over 10 ms. */
function unsentPictures(gl: WebGLRenderer, material: Material): Texture[] {
  return Object.values(material).filter((value): value is Texture => {
    if (!(value instanceof Texture) || value.isRenderTargetTexture || value.version === 0) return false;
    const { width = 0, height = 0 } = (value.image ?? {}) as { width?: number; height?: number };
    return width * height >= LARGE && (gl.properties.get(value) as { __version?: number }).__version !== value.version;
  });
}

const gates = new WeakMap<WebGLRenderer, ProgramGate>();

/** Stands between the main scene and the screen: the scene is drawn into `target`, and `finish` brings it to the screen. */
export interface ScreenStage {
  readonly target: WebGLRenderTarget;
  begin(gl: WebGLRenderer): void;
  finish(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void;
}

/** Shows the main scene through `stage` until the returned function is called. */
export function showThrough(gl: WebGLRenderer, stage: ScreenStage): () => void {
  const gate = gates.get(gl);
  if (!gate) return () => {};
  gate.stage = stage;
  return () => {
    if (gate.stage === stage) gate.stage = null;
  };
}

/** Resolves when `object`, hidden somewhere in the scene, can be shown without a pause. */
export async function prepareToShow(object: Object3D, { gl, scene, camera }: { gl: WebGLRenderer; scene: Scene; camera: Camera }): Promise<void> {
  const gate = gates.get(gl);
  await (gate ? gate.prepare(object) : gl.compileAsync(object, camera, scene));
}

/** three.js draws such a surface twice, its back and its front, each with a program of its own. */
const isTwoPass = (material: Material) => material.transparent && material.side === DoubleSide && !material.forceSinglePass;

/**
 * Keeps new shaders from freezing the page.
 *
 * three.js asks the driver for a new program and at once waits for it, one program after the other: about 90 ms each, so
 * eight seconds without a single frame when the city opens, and a stall for every new material after that. With the gate
 * an object whose program is not compiled yet is left out of the picture; after the frame all missing programs are
 * requested together, the driver compiles them side by side in the background (KHR_parallel_shader_compile), and each
 * object appears as soon as its own is ready. Browsers without the extension report every program as ready and wait as before.
 *
 * Large pictures of new materials are sent to the graphics card one after the other, not all in the frame that needs them.
 *
 * What is behind the camera or still hidden is requested too, once everything in view is there, so that turning around
 * shows it at once.
 *
 * Only draws of the main scene to the screen, and to its shadow map, are gated: the environment bake and other off-screen
 * passes need all they draw.
 */
export class ProgramGate {
  stage: ScreenStage | null = null;
  private readonly kept = new Set<Program>();
  private asked: { entries: Entry[]; done: () => void }[] = [];
  private readonly seen = new WeakMap<Material, Map<number, Entry>>();
  private fresh: Entry[] = [];
  private waiting: Entry[] = [];
  private open = false;
  private swept = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Stands for the shadow map while its programs are requested: they differ from those for the screen. */
  private readonly offscreen = new WebGLRenderTarget(1, 1);
  /** The same lights without the fog: three.js draws shadows without a scene, and fog is part of what a program is known by. */
  private readonly shadowScene: Scene;
  private readonly render: WebGLRenderer["render"];
  private readonly draw: WebGLRenderer["renderBufferDirect"];

  constructor(
    private readonly gl: WebGLRenderer,
    private readonly scene: Scene,
    private readonly invalidate: () => void,
    /** Told after every frame how many programs the picture still waits for. */
    private readonly onWaiting: (count: number) => void = () => {},
  ) {
    gates.set(gl, this);
    this.shadowScene = Object.create(scene, { fog: { value: null } }) as Scene;
    // Reading the compiler's messages back costs milliseconds per program. Development wants to see them.
    gl.debug.checkShaderErrors = import.meta.env.DEV;
    this.render = gl.render;
    this.draw = gl.renderBufferDirect;
    gl.render = (target, camera) => {
      if (target !== scene || gl.getRenderTarget() !== null) return this.render.call(gl, target, camera);
      this.frame(camera);
    };
    gl.renderBufferDirect = (camera, target, geometry, material, object, group) => {
      // Every piece of this batch is out of sight: three.js would still set up the shader and send its textures.
      if ((object as BatchedMesh).isBatchedMesh && (object as unknown as { _multiDrawCount: number })._multiDrawCount === 0) return;
      // The shadow pass draws without a scene.
      const shadow = (target as Scene | null) === null;
      if (this.open && (shadow || target === scene) && !this.admits(object, geometry, material, shadow)) return;
      this.draw.call(gl, camera, target, geometry, material, object, group);
    };
  }

  /** Gets everything ready that `object` is drawn with, also while it is hidden, so that showing it costs nothing extra. */
  prepare(object: Object3D): Promise<void> {
    const entries: Entry[] = [];
    this.collect(object, entries);
    if (entries.every((entry) => entry.ready)) return Promise.resolve();
    this.invalidate();
    return new Promise((done) => this.asked.push({ entries, done }));
  }

  dispose(): void {
    gates.delete(this.gl);
    for (const { done } of this.asked) done();
    this.asked = [];
    this.gl.render = this.render;
    this.gl.renderBufferDirect = this.draw;
    this.offscreen.dispose();
    if (this.timer) clearTimeout(this.timer);
  }

  private frame(camera: Camera): void {
    this.admit();
    this.stage?.begin(this.gl);
    this.pass(camera);
    if (performance.now() - this.swept > SWEEP && !this.waiting.some((entry) => entry.drawn)) this.sweep();
    if (this.fresh.length > 0) {
      const added = this.fresh;
      this.fresh = [];
      this.request(added, camera);
      // A new material that shares a finished program (most do) must not blink: draw this frame again, now with it.
      if (added.some((entry) => entry.ready && entry.drawn)) this.pass(camera);
    }
    this.stage?.finish(this.gl, this.scene, camera as PerspectiveCamera);
    this.asked = this.asked.filter(({ entries, done }) => {
      if (!entries.every((entry) => entry.ready)) return true;
      done();
      return false;
    });
    this.onWaiting(this.waiting.reduce((count, entry) => count + (entry.drawn ? 1 : 0), 0));
    if (this.waiting.length > 0 && !this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.invalidate();
      }, POLL);
    }
  }

  private pass(camera: Camera): void {
    this.open = true;
    if (this.stage) this.gl.setRenderTarget(this.stage.target);
    try {
      this.render.call(this.gl, this.scene, camera);
    } finally {
      this.open = false;
      if (this.stage) this.gl.setRenderTarget(null);
    }
  }

  private admits(object: Object3D, geometry: BufferGeometry, material: Material, shadow: boolean): boolean {
    let variants = this.seen.get(material);
    if (!variants) this.seen.set(material, (variants = new Map()));
    const depth = shadow ? (material as MeshDepthMaterial) : null;
    const variant = variantOf(object, geometry, material) | (depth ? depthVariantOf(depth) : 0);
    const known = variants.get(variant);
    if (known) return known.ready;
    const setup = depth && { side: depth.side, map: depth.map, alphaMap: depth.alphaMap, alphaTest: depth.alphaTest };
    this.add(variants, variant, { object, material, program: null, ready: false, shadow: setup, drawn: true });
    return false;
  }

  private add(variants: Map<number, Entry>, variant: number, entry: Entry): void {
    variants.set(variant, entry);
    this.fresh.push(entry);
  }

  /** Finds the materials nothing has been drawn with so far. */
  private sweep(): void {
    this.swept = performance.now();
    this.collect(this.scene);
  }

  private collect(root: Object3D, into?: Entry[]): void {
    root.traverse((object) => {
      const { isMesh, isPoints, isLine, isSprite, geometry, material } = object as Mesh & { isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
      if (!(isMesh || isPoints || isLine || isSprite) || !geometry || !material) return;
      for (const one of Array.isArray(material) ? material : [material]) {
        let variants = this.seen.get(one);
        if (!variants) this.seen.set(one, (variants = new Map()));
        const variant = variantOf(object, geometry, one);
        const twice = isTwoPass(one);
        const [first, second] = twice ? [(variant & ~SIDES) | (BackSide << 8), (variant & ~SIDES) | (FrontSide << 8)] : [variant, variant];
        const known = variants.get(first);
        if (known) into?.push(known);
        if (known) continue;
        const entry: Entry = { object, material: one, program: null, ready: false, shadow: null, drawn: false };
        this.add(variants, first, entry);
        if (twice) variants.set(second, entry);
        into?.push(entry);
      }
    });
  }

  /** Asks the driver for the programs of all new objects in one go, without waiting. */
  private request(entries: Entry[], camera: Camera): void {
    this.compile(entries.filter((entry) => !entry.shadow), camera, this.scene);
    const shadows = entries.filter((entry) => entry.shadow);
    if (shadows.length > 0) {
      this.gl.setRenderTarget(this.offscreen);
      this.compile(shadows, camera, this.shadowScene);
      this.gl.setRenderTarget(null);
    }
    for (const entry of entries) {
      this.keep(entry.program);
      entry.ready = !entry.program || (entry.program.isReady() && unsentPictures(this.gl, entry.material).length === 0);
      if (!entry.ready) this.waiting.push(entry);
    }
  }

  /**
   * three.js deletes a program with its last material, and the next building the player comes near asks for the same ones
   * again. There are about a hundred in the whole world, so they stay as long as the renderer.
   */
  private keep(program: Program | null): void {
    if (!program || this.kept.has(program)) return;
    this.kept.add(program);
    program.usedTimes += 1;
  }

  private compile(entries: Entry[], camera: Camera, scene: Scene): void {
    const programOf = (material: Material) => (this.gl.properties.get(material) as { currentProgram?: Program }).currentProgram ?? null;
    // compile() walks what it is given; this stands for "just these objects", lit like the whole scene.
    const only = {
      traverseVisible() {},
      traverse(visit: (object: Object3D) => void) {
        for (const entry of entries) {
          if (entry.shadow) {
            Object.assign(entry.material, entry.shadow);
            visit(Object.create(entry.object, { material: { value: entry.material } }) as Object3D);
          } else visit(entry.object);
          entry.program = programOf(entry.material);
        }
      },
    };
    this.gl.compile(only as unknown as Object3D, camera, scene);
  }

  private admit(): void {
    if (this.waiting.length === 0) return;
    const end = performance.now() + ADMIT_BUDGET;
    this.waiting = this.waiting.filter((entry) => {
      if (performance.now() > end || !entry.program!.isReady()) return true;
      for (const picture of unsentPictures(this.gl, entry.material)) {
        this.gl.initTexture(picture);
        if (performance.now() > end) return true;
      }
      entry.program!.getUniforms();
      entry.ready = true;
      return false;
    });
  }
}

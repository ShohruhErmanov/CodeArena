import { BatchedMesh, BoxGeometry, DataTexture, Fog, Mesh, MeshBasicMaterial, MeshDepthMaterial, PerspectiveCamera, Scene, type Camera, type Material, type Object3D, type WebGLRenderer } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prepareToShow, ProgramGate } from "./programGate";

interface FakeProgram {
  done: boolean;
  usedTimes: number;
  isReady: () => boolean;
  getUniforms: () => void;
}

/** Draws every visible mesh of a scene, like three.js, and compiles one program per material type and name. */
class FakeRenderer {
  readonly debug = { checkShaderErrors: true };
  readonly programs = new Map<string, FakeProgram>();
  readonly requests: string[][] = [];
  readonly sent: unknown[] = [];
  drawn: string[] = [];
  passes = 0;
  target: unknown = null;
  private readonly kept = new Map<unknown, { currentProgram?: FakeProgram; __version?: number }>();
  readonly properties = {
    get: (key: unknown) => {
      if (!this.kept.has(key)) this.kept.set(key, {});
      return this.kept.get(key)!;
    },
  };
  getRenderTarget = () => this.target;
  setRenderTarget = (target: unknown) => void (this.target = target);
  initTexture = (texture: DataTexture) => {
    this.sent.push(texture);
    this.properties.get(texture).__version = texture.version;
  };
  render = (scene: Object3D, camera: Camera) => {
    this.passes += 1;
    this.drawn = [];
    scene.traverseVisible((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) this.renderBufferDirect(camera, scene, mesh.geometry, mesh.material as Material, mesh, null);
    });
  };
  renderBufferDirect = (_camera: Camera, _scene: unknown, _geometry: unknown, _material: Material, object: Object3D, _group: unknown) => void this.drawn.push(object.name);
  compile = (objects: Object3D, _camera?: Camera, _scene?: Scene) => {
    const asked: string[] = [];
    objects.traverse((o) => {
      const { material } = o as Mesh<BoxGeometry, Material>;
      const key = material.name;
      if (!this.programs.has(key)) {
        const program: FakeProgram = { done: false, usedTimes: 0, isReady: () => program.done, getUniforms: vi.fn() };
        this.programs.set(key, program);
        asked.push(key);
      }
      this.properties.get(material).currentProgram = this.programs.get(key)!;
    });
    this.requests.push(asked);
  };
  finish(...names: string[]): void {
    for (const name of names) this.programs.get(name)!.done = true;
  }
}

const box = (name: string, program = name) => {
  const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ name: program }));
  mesh.name = name;
  return mesh;
};

describe("shader programs in the background", () => {
  let gl: FakeRenderer;
  let scene: Scene;
  let gate: ProgramGate;
  let waiting: number[];
  const invalidate = vi.fn();
  const camera = new PerspectiveCamera();
  const frame = () => gl.render(scene, camera);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    gl = new FakeRenderer();
    scene = new Scene();
    waiting = [];
    gate = new ProgramGate(gl as unknown as WebGLRenderer, scene, invalidate, (count) => waiting.push(count));
  });
  afterEach(() => {
    gate.dispose();
    vi.useRealTimers();
    invalidate.mockReset();
  });

  it("asks for all of them at once and draws each thing when its own is ready", () => {
    scene.add(box("wall"), box("roof"));
    frame();
    expect(gl.drawn).toEqual([]);
    expect(gl.requests).toEqual([["wall", "roof"]]);
    expect(waiting).toEqual([2]);
    gl.finish("roof");
    frame();
    expect(gl.drawn).toEqual(["roof"]);
    gl.finish("wall");
    frame();
    expect(gl.drawn).toEqual(["wall", "roof"]);
    expect(waiting.at(-1)).toBe(0);
    expect(gl.requests).toHaveLength(1);
  });

  it("asks for a frame while it waits, also when nothing else does", () => {
    scene.add(box("wall"));
    frame();
    vi.advanceTimersByTime(100);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it("does not let a new material blink whose program is known already", () => {
    scene.add(box("wall"));
    frame();
    gl.finish("wall");
    frame();
    scene.add(box("second wall", "wall"));
    frame();
    expect(gl.drawn).toEqual(["wall", "second wall"]);
  });

  it("gets hidden things ready before they are shown, large pictures included", async () => {
    const hall = box("hall");
    const picture = new DataTexture(new Uint8Array(1024 * 1024 * 4), 1024, 1024);
    picture.needsUpdate = true;
    hall.material.map = picture;
    hall.visible = false;
    scene.add(hall);
    let ready = false;
    const prepared = prepareToShow(hall, { gl: gl as unknown as WebGLRenderer, scene, camera }).then(() => (ready = true));
    frame();
    await Promise.resolve();
    expect(ready).toBe(false);
    gl.finish("hall");
    frame();
    frame();
    await prepared;
    expect(gl.sent).toEqual([picture]);
    hall.visible = true;
    const before = gl.passes;
    frame();
    expect(gl.drawn).toEqual(["hall"]);
    expect(gl.passes).toBe(before + 1);
  });

  it("does not take a program for a geometry with normals for ready when only the one without is", () => {
    const material = new MeshBasicMaterial({ name: "shared" });
    const bare = new Mesh(new BoxGeometry().deleteAttribute("normal"), material);
    bare.name = "bare";
    scene.add(bare);
    frame();
    gl.finish("shared");
    frame();
    const usual = new Mesh(new BoxGeometry(), material);
    usual.name = "usual";
    scene.add(usual);
    const asked = gl.requests.length;
    frame();
    expect(gl.requests).toHaveLength(asked + 1);
  });

  it("tells the shadows of things with and without a picture apart, though they share three's depth material", () => {
    const depth = new MeshDepthMaterial({ name: "depth" });
    const picture = new DataTexture(new Uint8Array(4), 1, 1);
    const [plain, pictured] = [box("plain"), box("pictured")];
    const asked: unknown[] = [];
    const { compile } = gl;
    scene.fog = new Fog("white");
    gl.compile = (objects, _, target) => {
      objects.traverse((o) => asked.push([((o as Mesh).material as MeshDepthMaterial).map, target!.fog]));
      compile(objects);
    };
    const shadowPass = (mesh: Mesh, map: DataTexture | null) => {
      depth.map = map;
      gl.renderBufferDirect(camera, null, mesh.geometry, depth, mesh, null);
    };
    // Like three.js: the shadow map is drawn within the frame, one object after the other.
    scene.add(plain);
    const draw = scene.traverseVisible.bind(scene);
    scene.traverseVisible = (visit) => {
      shadowPass(pictured, picture);
      shadowPass(plain, null);
      draw(visit);
    };
    frame();
    // Without fog, like the shadow pass itself: else the driver would be asked for each of them a second time, and waited for.
    expect(asked).toEqual([[null, scene.fog], [picture, null], [null, null]]);
  });

  it("keeps a program when its last material goes, once", () => {
    scene.add(box("wall"), box("other wall", "wall"));
    frame();
    gl.finish("wall");
    frame();
    expect(gl.programs.get("wall")!.usedTimes).toBe(1);
  });

  it("leaves out batches with nothing in sight, and everything else drawn elsewhere alone", () => {
    const batch = new BatchedMesh(1, 24, 36, new MeshBasicMaterial({ name: "batch" }));
    batch.name = "batch";
    scene.add(batch);
    frame();
    expect(gl.requests.flat()).toEqual(["batch"]); // found by the search
    gl.finish("batch");
    frame();
    expect(gl.drawn).toEqual([]);
    const sky = new Scene().add(box("sky"));
    gl.render(sky, camera);
    expect(gl.drawn).toEqual(["sky"]);
  });

  it("gives the renderer its own methods back and lets nobody wait for ever", async () => {
    const [render, draw] = [gl.render, gl.renderBufferDirect];
    const prepared = gate.prepare(scene.add(box("late")));
    gate.dispose();
    await expect(prepared).resolves.toBeUndefined();
    expect(gl.render).not.toBe(render);
    expect(gl.renderBufferDirect).not.toBe(draw);
    frame();
    expect(gl.drawn).toEqual(["late"]);
  });
});

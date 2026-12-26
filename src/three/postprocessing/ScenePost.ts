import type { Texture} from "three";
import {
  DepthTexture, HalfFloatType, LinearFilter, NearestFilter, NoBlending, ShaderMaterial, SRGBColorSpace, UnsignedByteType, UnsignedIntType, Vector2, WebGLRenderTarget,
  type Fog, type IUniform, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import type { ScreenStage } from "../utils/programGate";
import { BRIGHT, COMPOSE, DOWN, OCCLUSION, OCCLUSION_BLUR, UP, VERTEX } from "./shaders";

export interface PostQuality {
  /** Places looked at around every pixel for ambient occlusion. */
  occlusionSamples: number;
  /** Pictures for the glow of lights, from a quarter of the size on, each half the one before: more reach further. */
  glowLevels: number;
  /** 0 to 1; 0 leaves the picture as it is. */
  sharpen: number;
}

const MAX_DISTANCE = 80;
const pass = (fragmentShader: string, uniforms: Record<string, IUniform>, defines: Record<string, string | number> = {}) =>
  new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
const buffer = (type: typeof HalfFloatType | typeof UnsignedByteType) => new WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });

/**
 * Ambient occlusion, the glow of lights and light sharpening on the finished picture.
 *
 * The scene is drawn into a texture that three.js treats exactly like the screen (`isXRRenderTarget`: same tone curve,
 * same colour space). So every material keeps the shader program it has without this stage, a change of quality
 * compiles nothing anew, and all profiles have the same colours.
 */
export class ScenePost implements ScreenStage {
  readonly target: WebGLRenderTarget;
  private readonly open = buffer(UnsignedByteType);
  private readonly smooth = buffer(UnsignedByteType);
  private readonly levels: WebGLRenderTarget[];
  private readonly quad = new FullScreenQuad();
  private readonly size = new Vector2();
  private readonly depth = { value: null as Texture | null };
  private readonly range = { value: new Vector2() };
  private readonly occlusion: ShaderMaterial;
  private readonly blur = pass(OCCLUSION_BLUR, { uSource: { value: null }, uTexel: { value: new Vector2() } });
  private readonly bright = pass(BRIGHT, { uSource: { value: null }, uTexel: { value: new Vector2() }, uThreshold: { value: 1 } });
  private readonly down = pass(DOWN, { uSource: { value: null }, uTexel: { value: new Vector2() } });
  private readonly up = pass(UP, { uSource: { value: null }, uTexel: { value: new Vector2() } });
  private readonly compose: ShaderMaterial;

  /** `night`: 0 by day to 1 at night, asked every frame. Lamps glow in the dark; a white wall in the sun must not. */
  constructor(quality: PostQuality, private readonly night: () => number) {
    this.target = new WebGLRenderTarget(1, 1, { samples: 4, type: UnsignedByteType, colorSpace: SRGBColorSpace, minFilter: LinearFilter, magFilter: LinearFilter, stencilBuffer: false });
    // The shaders write display colours, like for the screen: the format must not convert them a second time.
    this.target.texture.internalFormat = "RGBA8";
    this.target.depthTexture = new DepthTexture(1, 1, UnsignedIntType);
    this.target.depthTexture.minFilter = this.target.depthTexture.magFilter = NearestFilter;
    Object.assign(this.target, { isXRRenderTarget: true });
    this.depth.value = this.target.depthTexture;
    this.levels = Array.from({ length: quality.glowLevels }, () => buffer(HalfFloatType));
    this.occlusion = pass(
      OCCLUSION,
      { uDepth: this.depth, uRange: this.range, uTexel: { value: new Vector2() }, uDepthSize: { value: new Vector2(1, 1) }, uSpan: { value: new Vector2() }, uFade: { value: MAX_DISTANCE } },
      { SAMPLES: quality.occlusionSamples, TURNS: quality.occlusionSamples > 10 ? "5.0" : "3.0" },
    );
    this.compose = pass(COMPOSE, {
      uPicture: { value: this.target.texture }, uOpen: { value: this.smooth.texture }, uBloom: { value: this.levels[0]!.texture },
      uTexel: { value: new Vector2() }, uGlow: { value: 0 }, uSharpen: { value: quality.sharpen },
    });
  }

  begin(gl: WebGLRenderer): void {
    const { width, height } = gl.getDrawingBufferSize(this.size);
    if (this.target.width === width && this.target.height === height) return;
    this.target.setSize(width, height);
    const half = (n: number, times = 1) => Math.max(1, Math.round(n / 2 ** times));
    this.open.setSize(half(width), half(height));
    this.smooth.setSize(half(width), half(height));
    this.levels.forEach((level, i) => level.setSize(half(width, i + 2), half(height, i + 2)));
  }

  finish(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
    const { info, autoClear } = gl;
    const { autoReset } = info;
    // The counters of the scene must not be wiped by these few triangles, and every pixel is written anyway.
    info.autoReset = false;
    gl.autoClear = false;
    try {
      this.occlude(gl, scene, camera);
      this.glow(gl);
      set(this.compose, "uTexel", 1 / this.target.width, 1 / this.target.height);
      this.draw(gl, this.compose, null);
    } finally {
      gl.autoClear = autoClear;
      info.autoReset = autoReset;
    }
  }

  dispose(): void {
    for (const target of [this.target, this.open, this.smooth, ...this.levels]) target.dispose();
    this.target.depthTexture?.dispose();
    for (const material of [this.occlusion, this.blur, this.bright, this.down, this.up, this.compose]) material.dispose();
    this.quad.dispose();
  }

  private occlude(gl: WebGLRenderer, scene: Scene, { projectionMatrix: { elements }, near, far }: PerspectiveCamera): void {
    this.range.value.set(near, far);
    set(this.occlusion, "uTexel", 1 / this.open.width, 1 / this.open.height);
    set(this.occlusion, "uDepthSize", this.target.width, this.target.height);
    set(this.occlusion, "uSpan", 1 / elements[0]!, 1 / elements[5]!);
    // In thick fog there is nothing left to shade a few steps away.
    this.occlusion.uniforms.uFade!.value = Math.min(MAX_DISTANCE, ((scene.fog as Fog | null)?.far ?? Infinity) * 0.25);
    this.draw(gl, this.occlusion, this.open);
    this.from(this.blur, this.open);
    this.draw(gl, this.blur, this.smooth);
  }

  private glow(gl: WebGLRenderer): void {
    const night = this.night();
    this.bright.uniforms.uThreshold!.value = 0.94 - 0.34 * night;
    this.compose.uniforms.uGlow!.value = 0.05 + 0.3 * night;
    this.from(this.bright, this.target);
    this.draw(gl, this.bright, this.levels[0]!);
    for (let i = 1; i < this.levels.length; i += 1) {
      this.from(this.down, this.levels[i - 1]!);
      this.draw(gl, this.down, this.levels[i]!);
    }
    for (let i = this.levels.length - 1; i > 0; i -= 1) {
      this.from(this.up, this.levels[i]!);
      this.draw(gl, this.up, this.levels[i - 1]!);
    }
  }

  private from(material: ShaderMaterial, source: WebGLRenderTarget): void {
    material.uniforms.uSource!.value = source.texture;
    set(material, "uTexel", 1 / source.width, 1 / source.height);
  }

  private draw(gl: WebGLRenderer, material: ShaderMaterial, into: WebGLRenderTarget | null): void {
    gl.setRenderTarget(into);
    this.quad.material = material;
    this.quad.render(gl);
  }
}

function set(material: ShaderMaterial, name: string, x: number, y: number): void {
  (material.uniforms[name]!.value as Vector2).set(x, y);
}

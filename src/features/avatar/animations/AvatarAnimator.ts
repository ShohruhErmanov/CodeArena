import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from "three";
import { AVATAR_CLIPS, type AvatarClip } from "../types/avatar";
import {
  CLIP_SETTINGS,
  clipTimeScale,
  stepAnimationMachine,
  type AnimationMachine,
  type LocomotionSample,
} from "./animationStateMachine";

interface Layer {
  action: AnimationAction;
  duration: number;
  weight: number;
  /** Weight when the current cross-fade began. */
  from: number;
}

/**
 * Walk and Run share one stride: at the same fraction of either clip the same foot is down.
 * A stride started from a standstill begins here, where the feet pass each other.
 */
const STRIDE_START = 0.25;

const isStride = (clip: AvatarClip) => clip === "Walk" || clip === "Run";

/**
 * Owns the avatar's AnimationMixer: configures loop modes, runs the state
 * machine and cross-fades between clips. Plain TypeScript (no React), so it is
 * unit-tested against the real GLB and keeps imperative mixer code out of components.
 *
 * Weights are set here instead of with fadeIn/fadeOut: they always add up to one, so an
 * interrupted fade carries on from the pose on screen and never lets the rest pose through.
 */
export class AvatarAnimator {
  private readonly mixer: AnimationMixer;
  private readonly layers = new Map<AvatarClip, Layer>();
  private readonly machine: AnimationMachine = { state: "Idle", elapsed: 0 };
  private current: AvatarClip | null = null;
  private fade = 1;
  private fadeDuration = 0;

  constructor(
    private readonly root: Object3D,
    clips: readonly AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root);
    for (const name of AVATAR_CLIPS) {
      const clip = clips.find((c) => c.name === name);
      if (!clip) continue;
      const action = this.mixer.clipAction(clip);
      const { loop } = CLIP_SETTINGS[name];
      action.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      this.layers.set(name, { action, duration: clip.duration, weight: 0, from: 0 });
    }
    this.show("Idle", 0);
  }

  /** Clips found in the asset (missing ones are skipped; the state machine still runs). */
  get availableClips(): AvatarClip[] {
    return [...this.layers.keys()];
  }

  get clip(): AvatarClip {
    return this.machine.state;
  }

  /** The action currently fading in or playing. */
  get activeAction(): AnimationAction | null {
    return this.current ? (this.layers.get(this.current)?.action ?? null) : null;
  }

  /** Share of a clip in the current pose, 0 to 1. */
  weightOf(clip: AvatarClip): number {
    return this.layers.get(clip)?.weight ?? 0;
  }

  /** Advances the state machine and the mixer by dt seconds; returns the clip now shown. */
  update(dt: number, sample: LocomotionSample): AvatarClip {
    if (stepAnimationMachine(this.machine, sample, dt)) this.show(this.machine.state, CLIP_SETTINGS[this.machine.state].fadeIn);
    this.blend(dt);
    const layer = this.current ? this.layers.get(this.current) : undefined;
    if (layer && this.current) {
      layer.action.setEffectiveTimeScale(clipTimeScale(this.current, sample.speed));
      if (isStride(this.current)) this.matchStride(this.current, layer);
    }
    this.mixer.update(dt);
    return this.machine.state;
  }

  /** Cuts to the standing pose (tour mode stops updating the avatar). */
  settle(): void {
    this.machine.state = "Idle";
    this.machine.elapsed = 0;
    this.show("Idle", 0);
    this.mixer.update(0);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.current = null;
  }

  private show(clip: AvatarClip, fadeDuration: number): void {
    const next = this.layers.get(clip);
    if (!next || (clip === this.current && fadeDuration > 0)) return;
    if (!CLIP_SETTINGS[clip].loop || next.weight === 0) {
      next.action.reset();
      if (isStride(clip)) next.action.time = this.stridePhase() * next.duration;
    }
    next.action.play();
    for (const layer of this.layers.values()) layer.from = layer.weight;
    this.current = clip;
    this.fade = 0;
    this.fadeDuration = fadeDuration;
    if (fadeDuration === 0) this.blend(0);
  }

  /** Phase of the stride on screen, so a change of gait keeps the same foot on the ground. */
  private stridePhase(): number {
    for (const clip of ["Walk", "Run"] as const) {
      const layer = this.layers.get(clip);
      if (layer && layer.weight > 0) return layer.action.time / layer.duration;
    }
    return STRIDE_START;
  }

  /** The gait fading out keeps step with the one fading in. */
  private matchStride(clip: AvatarClip, leader: Layer): void {
    const follower = this.layers.get(clip === "Walk" ? "Run" : "Walk");
    if (!follower || follower.weight === 0) return;
    follower.action.time = (leader.action.time / leader.duration) * follower.duration;
    follower.action.setEffectiveTimeScale((leader.action.getEffectiveTimeScale() * follower.duration) / leader.duration);
  }

  private blend(dt: number): void {
    if (this.fade >= 1) return;
    this.fade = this.fadeDuration > 0 ? Math.min(1, this.fade + dt / this.fadeDuration) : 1;
    const eased = this.fade * this.fade * (3 - 2 * this.fade);
    for (const [clip, layer] of this.layers) {
      const target = clip === this.current ? 1 : 0;
      layer.weight = this.fade === 1 ? target : layer.from + (target - layer.from) * eased;
      if (layer.weight > 0 || target === 1) layer.action.setEffectiveWeight(layer.weight);
      else layer.action.stop();
    }
  }
}

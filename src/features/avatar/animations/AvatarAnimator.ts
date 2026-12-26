import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from "three";
import { AVATAR_CLIPS, type AvatarClip } from "../types/avatar";
import {
  CLIP_SETTINGS,
  clipTimeScale,
  stepAnimationMachine,
  type AnimationMachine,
  type LocomotionSample,
} from "./animationStateMachine";
import { footIsDown, GAIT_CLIPS, GAIT_PAIRS, gaitMix, GAITS, isMoving, strideRate, type GaitClip } from "./gaits";

type ClipName = AvatarClip | GaitClip;

/** A state of the machine on screen. Walk and Run are each mixed from two clips. */
interface Layer {
  weight: number;
  /** Weight when the current cross-fade began. */
  from: number;
}

interface Part {
  action: AnimationAction;
  duration: number;
  weight: number;
}

/** A stride started from a standstill begins here: the left foot stands, the right one leaves the ground. */
const STRIDE_START = 0.25;

/** 1/s, how fast the mix of clips follows the speed; it hides the jump when a wall stops the body. */
const PACE_FOLLOW = 12;

const isGait = (clip: ClipName): clip is GaitClip => clip in GAITS;

/**
 * Owns the avatar's AnimationMixer: configures loop modes, runs the state
 * machine and cross-fades between clips. Plain TypeScript (no React), so it is
 * unit-tested against the real GLB and keeps imperative mixer code out of components.
 *
 * Weights are set here instead of with fadeIn/fadeOut: they always add up to one, so an
 * interrupted fade carries on from the pose on screen and never lets the rest pose through.
 *
 * All gait clips are played at one shared phase, advanced by distance and not by time: the same foot is down in each of
 * them, whatever the mix, and it stays where it stands.
 */
export class AvatarAnimator {
  private readonly mixer: AnimationMixer;
  private readonly parts = new Map<ClipName, Part>();
  private readonly layers = new Map<AvatarClip, Layer>();
  private readonly machine: AnimationMachine = { state: "Idle", elapsed: 0 };
  private readonly gait: Record<GaitClip, number> = { Stroll: 0, Walk: 0, Jog: 0, Run: 0 };
  private current: AvatarClip | null = null;
  private fade = 1;
  private fadeDuration = 0;
  private phase = STRIDE_START;
  private pace = 0;

  constructor(
    private readonly root: Object3D,
    clips: readonly AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root);
    for (const name of new Set<ClipName>([...AVATAR_CLIPS, ...GAIT_CLIPS])) {
      const clip = clips.find((c) => c.name === name);
      if (!clip) continue;
      const action = this.mixer.clipAction(clip);
      const loop = isGait(name) || CLIP_SETTINGS[name].loop;
      action.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);
      action.clampWhenFinished = !loop;
      if (isGait(name)) action.setEffectiveTimeScale(0);
      this.parts.set(name, { action, duration: clip.duration, weight: 0 });
      if (!isGait(name) || isMoving(name)) this.layers.set(name as AvatarClip, { weight: 0, from: 0 });
    }
    this.show("Idle", 0);
  }

  /** States the asset has a clip for (missing ones are skipped; the state machine still runs). */
  get availableClips(): AvatarClip[] {
    return [...this.layers.keys()];
  }

  get clip(): AvatarClip {
    return this.machine.state;
  }

  /** The action currently fading in or playing. */
  get activeAction(): AnimationAction | null {
    return this.current ? (this.parts.get(this.current)?.action ?? null) : null;
  }

  /** Where in the stride the left foot is, 0 to 1 (0: it strikes the ground). */
  get stridePhase(): number {
    return this.phase;
  }

  /** Share of a state in the current pose, 0 to 1. */
  weightOf(clip: AvatarClip): number {
    return this.layers.get(clip)?.weight ?? 0;
  }

  /** Whether the clips on screen want this foot to stand on the ground. */
  footDown(side: "left" | "right"): boolean {
    const { state } = this.machine;
    if (state === "Jump") return false;
    if (!isMoving(state)) return true;
    let stance = 0;
    let weight = 0;
    for (const clip of GAIT_CLIPS) {
      stance += this.gait[clip] * GAITS[clip].stance;
      weight += this.gait[clip];
    }
    if (weight === 0) return true;
    return footIsDown(side === "left" ? this.phase : (this.phase + 0.5) % 1, stance / weight);
  }

  /** Advances the state machine and the mixer by dt seconds; returns the clip now shown. */
  update(dt: number, sample: LocomotionSample): AvatarClip {
    if (stepAnimationMachine(this.machine, sample, dt)) this.show(this.machine.state, CLIP_SETTINGS[this.machine.state].fadeIn);
    this.pace += (sample.speed - this.pace) * (1 - Math.exp(-PACE_FOLLOW * dt));
    this.blend(dt);
    this.mix(dt, sample.speed);
    this.mixer.update(dt);
    return this.machine.state;
  }

  /** Cuts to the standing pose (tour mode stops updating the avatar). */
  settle(): void {
    this.machine.state = "Idle";
    this.machine.elapsed = 0;
    this.pace = 0;
    this.show("Idle", 0);
    this.mix(0, 0);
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
    if (!CLIP_SETTINGS[clip].loop) this.parts.get(clip)?.action.reset();
    if (isMoving(clip) && this.weightOf("Walk") === 0 && this.weightOf("Run") === 0) {
      this.phase = STRIDE_START;
      // Out of a jump or a landing the body already moves; from a standstill the first step is a short one.
      if (this.current === "Idle") this.pace = Math.min(this.pace, GAITS.Stroll.speed * 0.5);
    }
    for (const layer of this.layers.values()) layer.from = layer.weight;
    this.current = clip;
    this.fade = 0;
    this.fadeDuration = fadeDuration;
    if (fadeDuration === 0) this.blend(0);
  }

  private blend(dt: number): void {
    if (this.fade >= 1) return;
    this.fade = this.fadeDuration > 0 ? Math.min(1, this.fade + dt / this.fadeDuration) : 1;
    const eased = this.fade * this.fade * (3 - 2 * this.fade);
    for (const [clip, layer] of this.layers) {
      const target = clip === this.current ? 1 : 0;
      layer.weight = this.fade === 1 ? target : layer.from + (target - layer.from) * eased;
    }
  }

  /** Turns the weights of the states into weights of clips and moves the stride on. */
  private mix(dt: number, speed: number): void {
    let standing = this.weightOf("Idle");
    for (const state of ["Walk", "Run"] as const) {
      const [slow, fast] = GAIT_PAIRS[state];
      const weight = this.weightOf(state);
      const shares = gaitMix(state, this.pace);
      // An avatar without the slow clips (the earlier ones) plays the main clip alone.
      const pair = this.parts.has(slow);
      this.gait[slow] = pair ? weight * shares.slow : 0;
      this.gait[fast] = weight * (pair ? shares.fast : shares.fast + shares.slow);
      standing += weight * shares.still;
    }
    this.phase = (this.phase + dt * strideRate(speed, this.gait, standing)) % 1;
    for (const [clip, part] of this.parts) {
      if (isGait(clip)) {
        this.play(part, this.gait[clip]);
        part.action.time = this.phase * part.duration;
      } else {
        this.play(part, clip === "Idle" ? standing : this.weightOf(clip));
        part.action.setEffectiveTimeScale(clipTimeScale(clip));
      }
    }
  }

  private play(part: Part, weight: number): void {
    if (weight > 0 && part.weight === 0) part.action.play();
    if (weight === 0 && part.weight > 0) part.action.stop();
    if (weight > 0) part.action.setEffectiveWeight(weight);
    part.weight = weight;
  }
}

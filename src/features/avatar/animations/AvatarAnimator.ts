import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from "three";
import { AVATAR_CLIPS, type AvatarClip } from "../types/avatar";
import {
  CLIP_SETTINGS,
  clipTimeScale,
  stepAnimationMachine,
  type AnimationMachine,
  type LocomotionSample,
} from "./animationStateMachine";

/**
 * Owns the avatar's AnimationMixer: configures loop modes, runs the state
 * machine and cross-fades between clips. Plain TypeScript (no React), so it is
 * unit-tested against the real GLB and keeps imperative mixer code out of components.
 */
export class AvatarAnimator {
  private readonly mixer: AnimationMixer;
  private readonly actions = new Map<AvatarClip, AnimationAction>();
  private readonly machine: AnimationMachine = { state: "Idle", elapsed: 0 };
  private current: AnimationAction | null = null;

  constructor(
    private readonly root: Object3D,
    clips: readonly AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root);
    for (const name of AVATAR_CLIPS) {
      const clip = clips.find((c) => c.name === name);
      if (!clip) continue;
      const action = this.mixer.clipAction(clip);
      const settings = CLIP_SETTINGS[name];
      action.setLoop(settings.loop ? LoopRepeat : LoopOnce, settings.loop ? Infinity : 1);
      action.clampWhenFinished = !settings.loop;
      this.actions.set(name, action);
    }
    const idle = this.actions.get("Idle");
    if (idle) {
      idle.play();
      this.current = idle;
    }
  }

  /** Clips found in the asset (missing ones are skipped; the state machine still runs). */
  get availableClips(): AvatarClip[] {
    return [...this.actions.keys()];
  }

  get clip(): AvatarClip {
    return this.machine.state;
  }

  /** The action currently fading in or playing. */
  get activeAction(): AnimationAction | null {
    return this.current;
  }

  /** Advances the state machine and the mixer by dt seconds; returns the clip now shown. */
  update(dt: number, sample: LocomotionSample): AvatarClip {
    const changed = stepAnimationMachine(this.machine, sample, dt);
    const clip = this.machine.state;
    const next = this.actions.get(clip);
    if (next) {
      if (changed && next !== this.current) {
        const fade = CLIP_SETTINGS[clip].fadeIn;
        next.reset().setEffectiveWeight(1).fadeIn(fade).play();
        this.current?.fadeOut(fade);
        this.current = next;
      }
      next.setEffectiveTimeScale(clipTimeScale(clip, sample.speed));
    }
    this.mixer.update(dt);
    return clip;
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.current = null;
  }
}

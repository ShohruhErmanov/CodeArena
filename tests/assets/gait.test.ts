import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { Group, Vector3 } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { AvatarAnimator } from "../../src/features/avatar/animations/AvatarAnimator";
import { FootLock } from "../../src/features/avatar/animations/footLock";
import { GAIT_CLIPS, GAITS, type GaitClip } from "../../src/features/avatar/animations/gaits";
import { createCharacterState, DEFAULT_CONTROLLER_CONFIG, horizontalSpeed, stepCharacter, type MoveInput } from "../../src/features/character/controllers/characterController";
import type { CollisionWorld } from "../../src/features/character/physics/collision";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import { measureGait, range } from "./gaitMeasure";
import { parseGlb } from "./glb";

/**
 * The walk and the run of the player's character against measured people (sources in docs/3d/HUMAN_GAIT.md). The bands
 * are wider than the averages by about one standard deviation: a person, not a copy of the mean curve.
 */
const files = { full: MODEL_ASSETS.playerAvatar.path, light: MODEL_ASSETS.playerAvatarLite.path };
const models = {} as Record<keyof typeof files, GLTF>;
const COUNT = 100;

beforeAll(async () => {
  for (const [name, file] of Object.entries(files)) models[name as keyof typeof files] = await parseGlb(path.resolve(import.meta.dirname, "../../public", file));
});

describe.each(["full", "light"] as const)("gait clips of the %s character", (file) => {
  const samples = (clip: GaitClip) => measureGait(models[file], clip, COUNT);

  it("have the length the app moves them by", () => {
    for (const clip of GAIT_CLIPS) {
      const { duration } = models[file].animations.find((a) => a.name === clip)!;
      expect(duration * GAITS[clip].speed, clip).toBeCloseTo(GAITS[clip].stride, 2);
    }
  });

  it("keep the standing foot still at their speed", () => {
    for (const clip of GAIT_CLIPS) {
      const { speed, stance, stride } = GAITS[clip];
      const all = samples(clip);
      const places = all.flatMap((s, i) => (i / COUNT > 0.07 && i / COUNT < stance - 0.06 ? [s.leftBall.z + (i / COUNT) * stride] : []));
      expect(places.length, clip).toBeGreaterThan(15);
      expect(Math.max(...places) - Math.min(...places), `${clip} at ${speed} m/s`).toBeLessThan(0.012);
    }
  });

  it("bend the walking knee twice: a little when the leg takes the weight, a lot in the swing", () => {
    const knee = samples("Walk").map((s) => s.knee);
    expect(knee[0]).toBeLessThan(12);
    const loading = Math.max(...knee.slice(8, 22));
    expect(loading).toBeGreaterThan(13);
    expect(loading).toBeLessThan(25);
    expect(Math.min(...knee.slice(28, 46))).toBeLessThan(8);
    const swing = Math.max(...knee);
    expect(swing).toBeGreaterThan(55);
    expect(swing).toBeLessThan(74);
    expect(knee.indexOf(swing) / COUNT).toBeGreaterThan(0.66);
    expect(knee.indexOf(swing) / COUNT).toBeLessThan(0.78);
  });

  it("swing the hip and the ankle as far as people do", () => {
    const walk = samples("Walk");
    const { min: back, max: front } = range(walk, (s) => s.thigh);
    expect(front).toBeGreaterThan(22);
    expect(front).toBeLessThan(34);
    expect(back).toBeLessThan(-10);
    expect(back).toBeGreaterThan(-24);
    // Fukuchi et al. 2017 at 3.5 and 4.5 m/s: knee 109 to 119 degrees, ankle up 27, down 21 to 23.
    const run = samples("Run");
    expect(range(run, (s) => s.knee).max).toBeGreaterThan(104);
    expect(range(run, (s) => s.knee).max).toBeLessThan(124);
    expect(range(run, (s) => s.ankle).max).toBeGreaterThan(20);
    expect(range(run, (s) => s.ankle).max).toBeLessThan(31);
    expect(range(run, (s) => s.ankle).min).toBeLessThan(-15);
    expect(range(run, (s) => s.ankle).min).toBeGreaterThan(-28);
  });

  it("swing the arms against the legs, nearly straight when walking and bent when running", () => {
    for (const clip of GAIT_CLIPS) {
      const all = samples(clip);
      const arm = all.map((s) => s.upperArm);
      // The left arm is furthest back as the left heel lands.
      const back = arm.indexOf(Math.min(...arm)) / COUNT;
      expect(Math.min(back, 1 - back), clip).toBeLessThan(0.12);
    }
    expect(range(samples("Walk"), (s) => s.elbow).min).toBeLessThan(18);
    expect(range(samples("Run"), (s) => s.elbow).min).toBeGreaterThan(75);
  });

  it("turn the chest against the pelvis", () => {
    for (const clip of GAIT_CLIPS) {
      const all = samples(clip);
      const product = all.reduce((sum, s) => sum + s.chestYaw * s.pelvisYaw, 0);
      expect(product, clip).toBeLessThan(0);
    }
  });
});

const world: CollisionWorld = { colliders: [], walkables: [], bounds: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 } };
const DT = 1 / 60;
const NONE: MoveInput = { x: 0, y: 0, sprint: false, jumpPressed: false };

/** The player as the app moves and draws it, without the picture. */
function player() {
  const model = clone(models.full.scene) as Group;
  const node = new Group();
  node.add(model);
  const animator = new AvatarAnimator(model, models.full.animations);
  const feet = FootLock.for(model)!;
  const c = createCharacterState(0, 0, 0, world);
  const names = ["LeftToeBase", "RightToeBase"] as const;
  const balls = () => names.map((name) => model.getObjectByName(name)!.getWorldPosition(new Vector3()));
  const frame = (input: Partial<MoveInput>, camera = Math.PI) => {
    stepCharacter(c, { ...NONE, ...input }, camera, DT, world);
    node.position.set(c.x, c.y, c.z);
    node.rotation.y = c.yaw;
    const clip = animator.update(DT, { grounded: c.grounded, speed: horizontalSpeed(c), verticalSpeed: c.vy, airTime: c.airTime, landTimer: c.landTimer });
    feet.measure([animator.footDown("left"), animator.footDown("right")], clip === "Idle" && horizontalSpeed(c) < 0.15, DT);
    feet.apply(false);
    node.updateMatrixWorld(true);
    return balls();
  };
  return { model, animator, feet, c, frame };
}

/** Metres the feet moved over the ground while they were down, all together, and most any foot moved in one frame. */
function slide(p: ReturnType<typeof player>, frames: number, input: (i: number) => { input: Partial<MoveInput>; camera?: number }) {
  let slid = 0;
  let jump = 0;
  let before = p.frame(input(0).input, input(0).camera);
  for (let i = 1; i < frames; i += 1) {
    const step = input(i);
    const now = p.frame(step.input, step.camera);
    now.forEach((ball, side) => {
      const moved = Math.hypot(ball.x - before[side]!.x, ball.z - before[side]!.z);
      // Lower than a flat foot plus 6 mm, in both frames.
      if (ball.y < 0.048 && before[side]!.y < 0.048) slid += moved;
      jump = Math.max(jump, ball.distanceTo(before[side]!));
    });
    before = now;
  }
  return { slid, jump };
}

describe("the player on foot", () => {
  it("takes as many steps a minute as people do", () => {
    for (const [sprint, low, high] of [[false, 110, 130], [true, 165, 190]] as const) {
      const p = player();
      for (let i = 0; i < 120; i += 1) p.frame({ y: 1, sprint });
      let turns = 0;
      let last = p.animator.stridePhase;
      for (let i = 0; i < 600; i += 1) {
        p.frame({ y: 1, sprint });
        const phase = p.animator.stridePhase;
        turns += (phase - last + 1) % 1;
        last = phase;
      }
      const steps = (turns * 2 * 60) / 10;
      expect(steps).toBeGreaterThan(low);
      expect(steps).toBeLessThan(high);
    }
  });

  it("does not skate: starting, changing pace, turning and stopping", () => {
    const p = player();
    const { slid, jump } = slide(p, 600, (i) => {
      const camera = Math.PI + (i > 200 ? Math.sin((i - 200) / 40) * 0.9 : 0);
      return { input: i < 480 ? { y: 1, sprint: i > 90 && i < 330 } : {}, camera };
    });
    expect(slid).toBeLessThan(0.04);
    // A running foot swings forward at up to about 12 m/s.
    expect(jump).toBeLessThan(0.25);
  });

  it("brings both feet under the body after a stop, with a step and not a slide", () => {
    for (let wait = 60; wait < 120; wait += 7) {
      const p = player();
      for (let i = 0; i < wait; i += 1) p.frame({ y: 1 });
      let highest = 0;
      for (let i = 0; i < 120; i += 1) {
        p.frame({});
        highest = Math.max(highest, ...p.feet.states.map((s) => s.lift));
      }
      expect(highest).toBeGreaterThan(0.015);
      for (const state of p.feet.states) {
        expect(state.planted).toBe(true);
        expect(Math.hypot(state.dx, state.dz)).toBeLessThan(0.04);
      }
    }
  });

  it("keeps the feet out of the ground and the knees from locking", () => {
    const p = player();
    for (let i = 0; i < 600; i += 1) {
      for (const ball of p.frame({ y: i < 500 ? 1 : 0, sprint: i > 200 && i < 400 }, Math.PI + i / 90)) expect(ball.y).toBeGreaterThan(0.04);
    }
    expect(DEFAULT_CONTROLLER_CONFIG.walkSpeed).toBe(GAITS.Walk.speed);
    expect(DEFAULT_CONTROLLER_CONFIG.runSpeed).toBe(GAITS.Run.speed);
  });
});

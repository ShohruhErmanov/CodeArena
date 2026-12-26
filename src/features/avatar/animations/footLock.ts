import { Quaternion, Vector3, type Bone, type Object3D } from "three";
import { solveTwoBone, type LimbGoal } from "@/features/vehicles/avatar/driverPose";

/**
 * Keeps a foot that carries the body where it stands. The clips already move the planted foot back as fast as the body
 * moves forward; what is left are the moments no clip knows: mixing two of them, turning, starting and stopping. The ball
 * of the foot is held in the world with a two-bone IK on the leg, and when the body has come to rest, a foot left out of
 * place takes a small step under it, one foot at a time.
 */
export interface FootState {
  planted: boolean;
  /** World place and heading of the planted foot. */
  x: number;
  z: number;
  yaw: number;
  /** What is added to the pose of the clips now: metres, metres, radians, metres up. */
  dx: number;
  dz: number;
  dyaw: number;
  lift: number;
  /** Progress of a corrective step, 0 to 1; -1 when there is none. */
  step: number;
  stepTime: number;
  fromX: number;
  fromZ: number;
  fromYaw: number;
}

export interface FootSample {
  /** Ball of the foot as the clips put it, in the world. */
  x: number;
  z: number;
  /** Heading of the body, radians. */
  yaw: number;
  /** Height of the ball of the foot above the ground, metres. */
  height: number;
  /** Whether the clips want the foot on the ground. */
  down: boolean;
  /** The body is at rest: a displaced foot may step. */
  standing: boolean;
}

export const FOOT_LOCK = {
  /** Height of the ball joint above the ground when the sole is flat on it (measured on the rig). */
  ball: 0.042,
  /** A foot this low counts as landed. */
  landed: 0.056,
  /** A planted foot is not let go before the clips have lifted it this high: it would drag over the ground. */
  lifted: 0.048,
  /** Further than this from the clips' place a moving body has to take the foot along, in a quick step. */
  reach: 0.26,
  turn: 0.8,
  /** Further than this it is no movement but a jump to another place. */
  teleport: 0.9,
  /** 1/s, how fast a swinging foot returns to the clips. */
  settle: 13,
  /** Smaller differences at rest are left as they are. */
  tolerance: 0.03,
  turnTolerance: 0.14,
  /** Seconds of a step at rest and of a quick one on the move. */
  stepTime: 0.34,
  quickStepTime: 0.2,
  stepLift: 0.055,
} as const;

export function createFoot(): FootState {
  return { planted: false, x: 0, z: 0, yaw: 0, dx: 0, dz: 0, dyaw: 0, lift: 0, step: -1, stepTime: 0, fromX: 0, fromZ: 0, fromYaw: 0 };
}

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

function startStep(foot: FootState, seconds: number): void {
  foot.planted = false;
  foot.step = 0;
  foot.stepTime = seconds;
  foot.fromX = foot.dx;
  foot.fromZ = foot.dz;
  foot.fromYaw = foot.dyaw;
}

/** Advances one foot. `mayStep` is false while the other foot is off the ground. */
export function stepFoot(foot: FootState, sample: FootSample, mayStep: boolean, dt: number): void {
  if (foot.step >= 0) {
    foot.step = Math.min(1, foot.step + dt / foot.stepTime);
    const left = 1 - foot.step * foot.step * (3 - 2 * foot.step);
    foot.dx = foot.fromX * left;
    foot.dz = foot.fromZ * left;
    foot.dyaw = foot.fromYaw * left;
    const far = Math.min(1, 0.35 + Math.hypot(foot.fromX, foot.fromZ) / 0.35);
    foot.lift = FOOT_LOCK.stepLift * far * Math.sin(Math.PI * foot.step);
    if (foot.step === 1) foot.step = -1;
    return;
  }

  const holds = foot.planted ? sample.down || sample.height < FOOT_LOCK.lifted : sample.down && sample.height < FOOT_LOCK.landed;
  if (!holds) {
    foot.planted = false;
    const keep = Math.exp(-FOOT_LOCK.settle * dt);
    foot.dx *= keep;
    foot.dz *= keep;
    foot.dyaw *= keep;
    foot.lift *= keep;
    return;
  }

  if (!foot.planted) {
    foot.planted = true;
    foot.x = sample.x + foot.dx;
    foot.z = sample.z + foot.dz;
    foot.yaw = sample.yaw + foot.dyaw;
  }
  foot.dx = foot.x - sample.x;
  foot.dz = foot.z - sample.z;
  foot.dyaw = wrap(foot.yaw - sample.yaw);
  foot.lift = 0;
  const off = Math.hypot(foot.dx, foot.dz);
  const turned = Math.abs(foot.dyaw);
  if (off > FOOT_LOCK.teleport) {
    foot.planted = false;
    foot.dx = foot.dz = foot.dyaw = 0;
  } else if (sample.standing) {
    if (mayStep && (off > FOOT_LOCK.tolerance || turned > FOOT_LOCK.turnTolerance)) startStep(foot, FOOT_LOCK.stepTime);
  } else if (off > FOOT_LOCK.reach || turned > FOOT_LOCK.turn) startStep(foot, FOOT_LOCK.quickStepTime);
}

interface Leg {
  thigh: Bone;
  shin: Bone;
  foot: Bone;
  ball: Bone;
  state: FootState;
  goal: LimbGoal;
  /** World rotation the foot shall have. */
  rotation: Quaternion;
  /** How far the mixed clips have put the foot into the ground, metres. */
  sunk: number;
  /** Length of the leg in this frame's clip pose, hip to ankle. */
  reach: number;
}

const UP = new Vector3(0, 1, 0);
/** Share of the stretched leg the lock may use; beyond it the hips come down instead of the knee snapping straight. */
const STRETCH = 0.996;
const MAX_DROP = 0.07;

const hip = new Vector3();
const knee = new Vector3();
const ankle = new Vector3();
const ball = new Vector3();
const forward = new Vector3();
const line = new Vector3();
const turn = new Quaternion();
const parentTurn = new Quaternion();

export class FootLock {
  private constructor(
    private readonly root: Object3D,
    private readonly hips: Object3D,
    private readonly legs: readonly [Leg, Leg],
  ) {}

  /** Null for a rig without these bones: it is then drawn as the clips pose it. */
  static for(root: Object3D): FootLock | null {
    const bone = (name: string) => root.getObjectByName(name) as Bone | undefined;
    const leg = (side: "Left" | "Right"): Leg | null => {
      const [thigh, shin, foot, toes] = [bone(`${side}UpLeg`), bone(`${side}Leg`), bone(`${side}Foot`), bone(`${side}ToeBase`)];
      if (!thigh || !shin || !foot || !toes) return null;
      return { thigh, shin, foot, ball: toes, state: createFoot(), goal: { target: new Vector3(), pole: new Vector3(), weight: 1 }, rotation: new Quaternion(), sunk: 0, reach: 0 };
    };
    const [left, right, hips] = [leg("Left"), leg("Right"), bone("Hips")];
    return left && right && hips ? new FootLock(root, hips, [left, right]) : null;
  }

  /** The feet as they stand now, for tests. */
  get states(): readonly [FootState, FootState] {
    return [this.legs[0].state, this.legs[1].state];
  }

  reset(): void {
    for (const leg of this.legs) Object.assign(leg.state, createFoot());
  }

  /**
   * Reads the pose of the clips and decides where the feet go. Call it with the body upright (before any lean), so that
   * leaning tips the body over its feet and not the feet into the ground.
   */
  measure(down: readonly [boolean, boolean], standing: boolean, dt: number): void {
    this.root.updateWorldMatrix(true, true);
    const ground = this.root.matrixWorld.elements[13]!;
    forward.setFromMatrixColumn(this.root.matrixWorld, 2);
    const yaw = Math.atan2(forward.x, forward.z);
    // The foot further out of place steps first.
    const off = (leg: Leg) => Math.hypot(leg.state.dx, leg.state.dz);
    const first = off(this.legs[1]) > off(this.legs[0]) ? 1 : 0;
    for (const index of [first, 1 - first]) {
      const leg = this.legs[index]!;
      const other = this.legs[1 - index]!.state;
      ball.setFromMatrixPosition(leg.ball.matrixWorld);
      const height = ball.y - ground;
      leg.sunk = Math.max(0, FOOT_LOCK.ball - height);
      stepFoot(leg.state, { x: ball.x, z: ball.z, yaw, height, down: down[index]!, standing }, other.step < 0 && other.planted, dt);

      const { dx, dz, dyaw, lift } = leg.state;
      hip.setFromMatrixPosition(leg.thigh.matrixWorld);
      knee.setFromMatrixPosition(leg.shin.matrixWorld);
      ankle.setFromMatrixPosition(leg.foot.matrixWorld);
      leg.reach = hip.distanceTo(ankle);
      // The knee keeps pointing where the clip has it; a nearly straight leg points it forward.
      line.copy(ankle).sub(hip).normalize();
      leg.goal.pole.copy(knee).sub(hip);
      leg.goal.pole.addScaledVector(line, -leg.goal.pole.dot(line)).addScaledVector(forward, 0.02);
      turn.setFromAxisAngle(UP, dyaw / 2);
      leg.goal.pole.applyQuaternion(turn);
      turn.setFromAxisAngle(UP, dyaw);
      leg.goal.target.copy(ankle).sub(ball).applyQuaternion(turn).add(ball);
      leg.goal.target.x += dx;
      leg.goal.target.y += lift + leg.sunk;
      leg.goal.target.z += dz;
      leg.foot.getWorldQuaternion(leg.rotation).premultiply(turn);
    }
  }

  /** Moves the legs to the measured places. Call it after the lean has been set. */
  apply(leaning: boolean): void {
    const busy = this.legs.some(({ state, sunk }) => Math.abs(state.dx) + Math.abs(state.dz) + Math.abs(state.dyaw) + state.lift + sunk > 1e-4);
    if (!busy && !leaning) return;
    this.root.updateWorldMatrix(false, true);

    let drop = 0;
    for (const leg of this.legs) {
      hip.setFromMatrixPosition(leg.thigh.matrixWorld);
      const longest = Math.max(leg.reach, STRETCH * (leg.shin.position.length() + leg.foot.position.length()));
      const across = Math.hypot(hip.x - leg.goal.target.x, hip.z - leg.goal.target.z);
      const down = hip.y - leg.goal.target.y;
      drop = Math.max(drop, down - Math.sqrt(Math.max(0, longest * longest - across * across)));
    }
    if (drop > 0 && this.hips.parent) {
      hip.setFromMatrixPosition(this.hips.matrixWorld);
      hip.y -= Math.min(MAX_DROP, drop);
      this.hips.position.copy(this.hips.parent.worldToLocal(hip));
      this.hips.updateWorldMatrix(false, true);
    }

    for (const leg of this.legs) {
      solveTwoBone(leg.thigh, leg.shin, leg.foot, leg.goal);
      leg.shin.getWorldQuaternion(parentTurn);
      leg.foot.quaternion.copy(leg.rotation).premultiply(parentTurn.invert());
      leg.foot.updateWorldMatrix(false, true);
    }
  }
}

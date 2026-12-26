import { groundHeightAt, resolveCircle, type CollisionWorld } from "../physics/collision";

export interface ControllerConfig {
  walkSpeed: number;
  runSpeed: number;
  /** m/s² toward the target velocity while input is held. */
  acceleration: number;
  /** m/s² toward zero when input is released. */
  deceleration: number;
  /** Fraction of ground acceleration available in the air. */
  airControl: number;
  gravity: number;
  jumpSpeed: number;
  /** Grace period after walking off an edge during which a jump still works. */
  coyoteTime: number;
  /** A jump pressed this long before landing still fires on touchdown. */
  jumpBuffer: number;
  /** Minimum time between jumps (prevents bunny-hop spam on the landing frame). */
  jumpCooldown: number;
  radius: number;
  /** Height the character can step up or down without leaving the ground. */
  stepHeight: number;
  /** Rotation speed toward the movement direction, 1/s (exponential). */
  turnRate: number;
  maxFallSpeed: number;
  /** Airborne time after which touchdown counts as a landing (plays Land). */
  landingAirTime: number;
  landingDuration: number;
}

/**
 * Human-scale movement (2026-12-21): a brisk walk (1.6 m/s) and a run (4.2 m/s) as people move, the body speeding up
 * and stopping over a few tenths of a second, Earth's gravity and a 0.55 m standing jump (0.67 s in the air, the
 * length of the Jump clip). The clips were made for exactly these two speeds and two slower ones (avatar/animations/gaits.ts).
 * Speeding up and stopping take a step or two (2026-12-26), which gives the legs time to do them.
 */
export const DEFAULT_CONTROLLER_CONFIG: ControllerConfig = {
  walkSpeed: 1.6,
  runSpeed: 4.2,
  acceleration: 6.5,
  deceleration: 8,
  airControl: 0.2,
  gravity: 9.81,
  jumpSpeed: 3.3,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  jumpCooldown: 0.25,
  radius: 0.35,
  stepHeight: 0.4,
  turnRate: 10,
  maxFallSpeed: 40,
  landingAirTime: 0.35,
  landingDuration: 0.38,
};

export interface CharacterState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Model heading, radians (0 faces +Z). */
  yaw: number;
  grounded: boolean;
  airTime: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpCooldownTimer: number;
  landTimer: number;
}

export interface MoveInput {
  /** Strafe, -1 (left) … 1 (right). */
  x: number;
  /** Forward, -1 (back) … 1 (forward). */
  y: number;
  sprint: boolean;
  /** True on the step the jump was pressed (edge), not while held. */
  jumpPressed: boolean;
}

export interface StepEvents {
  jumped: boolean;
  landed: boolean;
  collided: boolean;
}

export function createCharacterState(x: number, z: number, yaw: number, world: CollisionWorld): CharacterState {
  return {
    x,
    y: groundHeightAt(world, x, z),
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    grounded: true,
    airTime: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpCooldownTimer: 0,
    landTimer: 0,
  };
}

/** Movement direction on the ground for camera yaw (camera sits at +sin/+cos of yaw behind the target). */
export function cameraRelativeDirection(input: Pick<MoveInput, "x" | "y">, cameraYaw: number): { x: number; z: number } {
  const forwardX = -Math.sin(cameraYaw);
  const forwardZ = -Math.cos(cameraYaw);
  const rightX = Math.cos(cameraYaw);
  const rightZ = -Math.sin(cameraYaw);
  let x = forwardX * input.y + rightX * input.x;
  let z = forwardZ * input.y + rightZ * input.x;
  const length = Math.hypot(x, z);
  if (length > 1) {
    x /= length;
    z /= length;
  }
  return { x, z };
}

function approach(current: number, target: number, maxDelta: number): number {
  if (current < target) return Math.min(current + maxDelta, target);
  return Math.max(current - maxDelta, target);
}

function shortestAngle(from: number, to: number): number {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function horizontalSpeed(state: CharacterState): number {
  return Math.hypot(state.vx, state.vz);
}

/**
 * Advances the character by dt seconds (mutates `state`). Deterministic and
 * frame-rate independent when called with fixed steps. Order: timers → input →
 * horizontal velocity → jump → gravity → move + collide → ground snap → facing.
 */
export function stepCharacter(
  state: CharacterState,
  input: MoveInput,
  cameraYaw: number,
  dt: number,
  world: CollisionWorld,
  config: ControllerConfig = DEFAULT_CONTROLLER_CONFIG,
): StepEvents {
  const events: StepEvents = { jumped: false, landed: false, collided: false };

  state.jumpCooldownTimer = Math.max(0, state.jumpCooldownTimer - dt);
  state.landTimer = Math.max(0, state.landTimer - dt);
  state.coyoteTimer = state.grounded ? config.coyoteTime : Math.max(0, state.coyoteTimer - dt);
  state.jumpBufferTimer = input.jumpPressed ? config.jumpBuffer : Math.max(0, state.jumpBufferTimer - dt);

  // Horizontal velocity toward the camera-relative target.
  const direction = cameraRelativeDirection(input, cameraYaw);
  const hasInput = direction.x !== 0 || direction.z !== 0;
  const speed = input.sprint ? config.runSpeed : config.walkSpeed;
  const targetVx = direction.x * speed;
  const targetVz = direction.z * speed;
  const rate = (hasInput ? config.acceleration : config.deceleration) * (state.grounded ? 1 : config.airControl);
  // Approach along the velocity-difference vector so diagonals accelerate as fast as axes.
  const dvx = targetVx - state.vx;
  const dvz = targetVz - state.vz;
  const dvLength = Math.hypot(dvx, dvz);
  const maxDelta = rate * dt;
  if (dvLength <= maxDelta || dvLength === 0) {
    state.vx = targetVx;
    state.vz = targetVz;
  } else {
    state.vx += (dvx / dvLength) * maxDelta;
    state.vz += (dvz / dvLength) * maxDelta;
  }

  // Jump: buffered press + (grounded or coyote time) + cooldown.
  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0 && state.jumpCooldownTimer === 0) {
    state.vy = config.jumpSpeed;
    state.grounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    state.jumpCooldownTimer = config.jumpCooldown;
    state.landTimer = 0;
    events.jumped = true;
  }

  if (!state.grounded) {
    state.vy = approach(state.vy, -config.maxFallSpeed, config.gravity * dt);
    state.airTime += dt;
  }

  // Move horizontally, then push out of colliders.
  const resolved = resolveCircle(world, state.x + state.vx * dt, state.z + state.vz * dt, config.radius, state.y, config.stepHeight);
  if (resolved.collided) {
    events.collided = true;
    // Remove velocity into the obstacle: keep only what the resolution allowed.
    if (dt > 0) {
      const allowedVx = (resolved.x - state.x) / dt;
      const allowedVz = (resolved.z - state.z) / dt;
      if (Math.abs(allowedVx) < Math.abs(state.vx)) state.vx = allowedVx;
      if (Math.abs(allowedVz) < Math.abs(state.vz)) state.vz = allowedVz;
    }
  }
  state.x = resolved.x;
  state.z = resolved.z;

  // Vertical: integrate, then snap to the ground.
  const ground = groundHeightAt(world, state.x, state.z, state.y + config.stepHeight);
  if (state.grounded) {
    const drop = state.y - ground;
    if (Math.abs(drop) <= config.stepHeight) {
      state.y = ground; // follow steps and small drops without leaving the ground
      state.vy = 0;
    } else {
      state.grounded = false; // walked off a real ledge
      state.airTime = 0;
    }
  } else {
    state.y += state.vy * dt;
    if (state.y <= ground && state.vy <= 0) {
      state.y = ground;
      state.vy = 0;
      state.grounded = true;
      if (state.airTime >= config.landingAirTime) {
        state.landTimer = config.landingDuration;
        events.landed = true;
      }
      state.airTime = 0;
    }
  }

  // Face the movement direction (only while actually moving).
  const moving = Math.hypot(state.vx, state.vz);
  if (hasInput && moving > 0.2) {
    const targetYaw = Math.atan2(state.vx, state.vz);
    const blend = 1 - Math.exp(-config.turnRate * dt);
    state.yaw += shortestAngle(state.yaw, targetYaw) * blend;
  }

  return events;
}

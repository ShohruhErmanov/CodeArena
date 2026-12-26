import type { Ground } from "./ground";
import { BODY_RADIUS } from "./walkMap";

/** Anything on the pavement that people walk around: each other, and the player. */
export interface Body {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

export interface Obstacle extends Body {
  radius: number;
}

/** Metres. */
const NOTICE = 5;
/** Seconds ahead in which a near miss matters. */
const LOOK_AHEAD = 3;
/** Air kept between two people who pass each other. */
const PASSING = 0.3;
const MAX_SIDE_SPEED = 0.95;

/**
 * Bends the wanted velocity around everybody who would come too close. Whoever meets somebody head-on keeps to the
 * right, so both give way; with no room to the side people slow down and let the other one pass.
 */
export function avoid(self: Body, wanted: { vx: number; vz: number }, obstacles: Iterable<Obstacle>, map: Pick<Ground, "isPassable">): void {
  const speed = Math.hypot(wanted.vx, wanted.vz);
  if (speed < 0.05) return;
  const forwardX = wanted.vx / speed;
  const forwardZ = wanted.vz / speed;
  const rightX = -forwardZ;
  const rightZ = forwardX;
  let side = 0;
  let slow = 1;
  let oncoming = false;
  for (const other of obstacles) {
    const dx = other.x - self.x;
    const dz = other.z - self.z;
    const distance = Math.hypot(dx, dz);
    const ahead = dx * forwardX + dz * forwardZ;
    if (distance > NOTICE || distance < 1e-6 || ahead < -0.2) continue;
    const touching = BODY_RADIUS + other.radius;
    const rvx = other.vx - wanted.vx;
    const rvz = other.vz - wanted.vz;
    const closing = -(dx * rvx + dz * rvz);
    if (closing <= 0) continue;
    const time = closing / (rvx * rvx + rvz * rvz);
    if (time > LOOK_AHEAD) continue;
    const missX = dx + rvx * time;
    const missZ = dz + rvz * time;
    const miss = Math.hypot(missX, missZ);
    const needed = touching + PASSING;
    if (miss >= needed) continue;
    const onRight = missX * rightX + missZ * rightZ;
    const urgency = (1 - miss / needed) * (1 - time / LOOK_AHEAD);
    side += (onRight < -0.12 || Math.abs(onRight) <= 0.12 ? 1 : -1) * urgency * 2.2;
    if (other.vx * forwardX + other.vz * forwardZ < -0.3) oncoming = true;
    if (Math.abs(dx * rightX + dz * rightZ) < touching) slow = Math.min(slow, Math.max(0.12, (distance - touching) / 1.1));
  }
  side = Math.max(-MAX_SIDE_SPEED, Math.min(MAX_SIDE_SPEED, side));
  if (Math.abs(side) > 0.05) {
    const isFree = (sign: number) =>
      map.isPassable(self.x + rightX * sign * 0.6, self.z + rightZ * sign * 0.6) &&
      map.isPassable(self.x + rightX * sign * 0.6 + forwardX * 0.7, self.z + rightZ * sign * 0.6 + forwardZ * 0.7);
    if (!isFree(Math.sign(side))) {
      // On a narrow pavement the one at the kerb goes straight on: the other one steps onto the grass.
      if (!oncoming && isFree(-Math.sign(side))) side = -side;
      else {
        side = 0;
        slow = Math.min(slow, 0.5);
      }
    }
  }
  wanted.vx = forwardX * speed * slow + rightX * side;
  wanted.vz = forwardZ * speed * slow + rightZ * side;
}

/** Last resort: nobody ever stands inside somebody else. `give` is the share of the correction this body takes. */
export function pushApart(self: Body, other: Body, minimum: number, give: number): void {
  const dx = self.x - other.x;
  const dz = self.z - other.z;
  const distance = Math.hypot(dx, dz);
  if (distance >= minimum) return;
  const push = (minimum - distance) * give;
  const nx = distance > 1e-6 ? dx / distance : 1;
  const nz = distance > 1e-6 ? dz / distance : 0;
  self.x += nx * push;
  self.z += nz * push;
}

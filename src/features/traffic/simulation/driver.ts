/**
 * Car following after the Intelligent Driver Model (Treiber, Hennecke, Helbing 2000): the acceleration a calm driver
 * chooses from the free road, the gap and the closing speed. Pure functions.
 */
export interface DriverStyle {
  /** Pulling away and comfortable braking, m/s². */
  accel: number;
  brake: number;
  /** Gap to the vehicle in front at a standstill, metres, and while driving, seconds. */
  gap: number;
  headway: number;
  /** Share of the speed limit this driver keeps to. */
  pace: number;
}

export const HARDEST_BRAKING = 8;
/** Braking harder than this is an emergency stop. */
export const EMERGENCY = 4.5;

/** Acceleration on a free road that wants to be driven at `wanted`. */
export function freeAcceleration(speed: number, wanted: number, style: DriverStyle): number {
  if (speed > wanted) return Math.max(-style.brake * 1.3, (wanted - speed) * 1.6);
  return style.accel * (1 - (speed / Math.max(0.1, wanted)) ** 4);
}

/** What following somebody takes off the acceleration. `gap` from bumper to bumper; `still` is the gap wanted at rest. */
export function gapBraking(speed: number, gap: number, leaderSpeed: number, still: number, headway: number, style: DriverStyle): number {
  if (gap <= 0.05) return -HARDEST_BRAKING;
  const wanted = still + Math.max(0, speed * headway + (speed * (speed - leaderSpeed)) / (2 * Math.sqrt(style.accel * style.brake)));
  // A car that joins in front makes the gap small at once; brake as hard as the speeds need, not as the lost gap suggests.
  const closing = Math.max(0, speed - leaderSpeed);
  const needed = (closing * closing) / (2 * Math.max(0.3, gap - still * 0.6));
  return -Math.min(style.accel * (wanted / gap) ** 2, style.accel + Math.max(style.brake, needed * 1.35));
}

/** Steady braking that stops within a distance. */
export const brakingFor = (speed: number, distance: number): number => (distance <= 0 ? Infinity : (speed * speed) / (2 * distance));

/** Braking to a standstill at a line; the last half metre is not worth crawling for. */
export function stopBraking(speed: number, distance: number, style: DriverStyle): number {
  if (distance < 0.9 && speed < 0.25) return -style.accel * 2;
  return gapBraking(speed, distance, 0, 0.4, 0.1, style);
}

/** Seconds to cover a distance, pulling away from `speed` up to `top`. */
export function timeToCover(distance: number, speed: number, accel: number, top: number): number {
  if (distance <= 0) return 0;
  const v = Math.min(speed, top);
  const ramp = (top * top - v * v) / (2 * accel);
  if (distance <= ramp) return (Math.sqrt(v * v + 2 * accel * distance) - v) / accel;
  return (top - v) / accel + (distance - ramp) / top;
}

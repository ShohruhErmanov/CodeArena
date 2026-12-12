export const JOYSTICK_RADIUS = 52; // px, knob travel
const DEAD_ZONE = 0.12;

/** Maps a knob offset (px) to stick axes with a dead zone; y is forward-positive. */
export function joystickAxes(dx: number, dy: number, radius = JOYSTICK_RADIUS): { x: number; y: number } {
  const length = Math.hypot(dx, dy);
  if (length === 0) return { x: 0, y: 0 };
  const clamped = Math.min(length, radius);
  const magnitude = clamped / radius;
  if (magnitude < DEAD_ZONE) return { x: 0, y: 0 };
  const scaled = (magnitude - DEAD_ZONE) / (1 - DEAD_ZONE);
  return { x: (dx / length) * scaled, y: (-dy / length) * scaled };
}

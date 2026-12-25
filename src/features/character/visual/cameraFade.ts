/** Camera to head distances, metres. The player can zoom in to 1.2 m, a little less while running, so only walls cause a fade. */
export const CAMERA_FADE = { start: 0.9, end: 0.65 } as const;

/**
 * Avatar opacity for a camera this close. When a wall pushes the camera up to the character,
 * the avatar dissolves instead of being cut open by the camera's near plane.
 */
export function cameraFadeOpacity(distance: number): number {
  const t = Math.min(1, Math.max(0, (distance - CAMERA_FADE.end) / (CAMERA_FADE.start - CAMERA_FADE.end)));
  return t * t * (3 - 2 * t);
}

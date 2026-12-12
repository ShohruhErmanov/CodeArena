/** Extra distance before a loaded district unloads again, so its edge never flickers. */
export const STREAM_HYSTERESIS = 30;

/** Decides whether a district should be resident given the focus distance and its current state. */
export function shouldStream(distance: number, radius: number, loaded: boolean): boolean {
  return loaded ? distance <= radius + STREAM_HYSTERESIS : distance <= radius;
}

/**
 * The page's one AudioContext. A second one costs as much again, and one that is made after a key press starts the sound
 * device at once and holds the page up for half a second. So it is made early, asleep, and only woken when it is needed:
 * waking happens in the background. (Chrome notes in the console that it waits for a key press. That is the intention.)
 */
let context: AudioContext | null = null;
let failed = false;
const users = new Set<object>();

/** Makes the sleeping context, for example while the loading screen is up. Null where there is no sound. */
export function audioContext(): AudioContext | null {
  if (context || failed || typeof AudioContext === "undefined") return context;
  try {
    context = new AudioContext();
  } catch {
    failed = true; // no sound device
  }
  return context;
}

/** `user` is about to be heard. */
export function wakeAudio(user: object): void {
  users.add(user);
  if (context?.state === "suspended") void context.resume().catch(() => undefined);
}

/** `user` is silent for now. When everybody is, nothing is computed any more. */
export function restAudio(user: object): void {
  if (!users.delete(user) || users.size > 0) return;
  if (context?.state === "running") void context.suspend().catch(() => undefined);
}
